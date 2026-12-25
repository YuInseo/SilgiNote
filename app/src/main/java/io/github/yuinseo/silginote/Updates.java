package io.github.yuinseo.silginote;

import android.app.job.JobInfo;
import android.app.job.JobScheduler;
import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.*;
import android.os.Build;
import java.io.*;
import java.net.URL;
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.Set;
import java.util.HashSet;
import java.util.concurrent.*;
import javax.net.ssl.HttpsURLConnection;
import org.json.JSONObject;

/** Release files always come from this repository. No remote URLs from the WebView. */
final class Updates {
    private static final String BASE="https://github.com/YuInseo/SilgiNote/releases/";
    private static final int JOB=3271;
    private static final long HOUR=3600000L;
    private static final Set<String> HOSTS=new HashSet<>(Arrays.asList(
        "github.com","objects.githubusercontent.com","release-assets.githubusercontent.com"));
    static final ExecutorService worker=Executors.newSingleThreadExecutor();
    private final Context ctx;
    private final SharedPreferences prefs;
    private final PackageInfo current;
    private final int flags = Build.VERSION.SDK_INT>=28 ?
        PackageManager.GET_SIGNING_CERTIFICATES : PackageManager.GET_SIGNATURES;

    Updates(Context app) {
        ctx=app.getApplicationContext();
        prefs=ctx.getSharedPreferences("updates",Context.MODE_PRIVATE);
        try {current=ctx.getPackageManager().getPackageInfo(ctx.getPackageName(),flags);}
        catch(PackageManager.NameNotFoundException e){throw new IllegalStateException(e);}
    }

    boolean enabled(){return prefs.getBoolean("auto",true);}
    void configure(boolean active){
        prefs.edit().putBoolean("auto",active).apply();
        JobScheduler jobs=ctx.getSystemService(JobScheduler.class);
        if(jobs==null)return;
        if(!active){jobs.cancel(JOB);return;}
        if(jobs.getPendingJob(JOB)==null){
            JobInfo job=new JobInfo.Builder(JOB,new ComponentName(ctx,UpdateJob.class))
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_UNMETERED)
                .setPeriodic(12*HOUR).build();
            jobs.schedule(job);
        }
    }
    String currentName(){return current.versionName;}
    private static long code(PackageInfo info){
        return Build.VERSION.SDK_INT>=28 ? info.getLongVersionCode() : info.versionCode;
    }
    private Signature[] signers(PackageInfo info){
        return Build.VERSION.SDK_INT>=28 ? info.signingInfo.getApkContentsSigners() : info.signatures;
    }
    private File file(long version){
        return new File(new File(ctx.getCacheDir(),"updates"),"SilgiNote-"+version+".apk");
    }
    long available(){
        long v=prefs.getLong("version",0L);
        return v>code(current) && file(v).isFile() ? v : 0L;
    }
    String ready(){return available()>0 ? prefs.getString("name","") : "";}
    private static void transfer(URL url,OutputStream out,int max) throws IOException {
        for(int r=0;r<6;r++){
            if(!"https".equals(url.getProtocol()) || !HOSTS.contains(url.getHost()) ||
                url.getUserInfo()!=null || (url.getPort()!=-1 && url.getPort()!=443))
                throw new IOException("Unexpected update host");
            HttpsURLConnection c=(HttpsURLConnection)url.openConnection();
            try{
                c.setInstanceFollowRedirects(false);
                c.setUseCaches(false);
                c.setConnectTimeout(10000);c.setReadTimeout(16000);
                c.setRequestProperty("User-Agent","SilgiNote-Android");
                int status=c.getResponseCode();
                if(status>=300 && status<400){
                    String location=c.getHeaderField("Location");
                    if(location==null)throw new IOException("Missing location");
                    url=new URL(url,location);continue;
                }
                if(status==404)throw new FileNotFoundException("Release is not ready");
                if(status!=200 || c.getContentLengthLong()>max)throw new IOException("HTTP "+status);
                try(InputStream stream=c.getInputStream()){
                    byte[] buf=new byte[16384];
                    int n,total=0;
                    while((n=stream.read(buf))!=-1){
                        total+=n;
                        if(total>max || Thread.currentThread().isInterrupted())throw new IOException("Stopped");
                        out.write(buf,0,n);
                    }
                }
                return;
            }finally{c.disconnect();}
        }
        throw new IOException("Too many redirects");
    }
    private void verify(File apk,long v,String name,String hash) throws Exception{
        MessageDigest digest=MessageDigest.getInstance("SHA-256");
        try(InputStream in=new FileInputStream(apk)){
            byte[] buf=new byte[16384];int n;
            while((n=in.read(buf))!=-1)digest.update(buf,0,n);
        }
        StringBuilder hex=new StringBuilder();
        for(byte b:digest.digest())hex.append(String.format(java.util.Locale.ROOT,"%02x",b&255));
        if(!hex.toString().equals(hash))throw new SecurityException("Checksum mismatch");
        PackageInfo got=ctx.getPackageManager().getPackageArchiveInfo(apk.getAbsolutePath(),flags);
        if(got==null || !current.packageName.equals(got.packageName) ||
            code(got)!=v || v<=code(current) || !name.equals(got.versionName) ||
            signers(current)==null || signers(current).length==0 || !Arrays.equals(signers(current),signers(got)))
            throw new SecurityException("Untrusted APK");
    }
    File verified() throws Exception {
        long v=available();
        if(v==0)throw new IOException("Missing release");
        File apk=file(v);
        verify(apk,v,ready(),prefs.getString("digest",""));
        return apk;
    }
    void check(boolean manual) throws Exception{
        long now=System.currentTimeMillis();
        long delta=now-prefs.getLong("last",0);
        if(!manual && (!enabled() || (delta>=0 && delta<4*HOUR)))return;
        ByteArrayOutputStream meta=new ByteArrayOutputStream();
        transfer(new URL(BASE+"latest/download/version.json"),meta,16384);
        JSONObject json=new JSONObject(meta.toString("UTF-8"));
        String name=json.getString("versionName"),hash=json.getString("sha256");
        long v=json.getLong("versionCode");
        if(!name.matches("[0-9]+\\.[0-9]+\\.[0-9]+") || !hash.matches("[a-f0-9]{64}"))
            throw new SecurityException("Invalid metadata");
        if(v>code(current) && v>=available()){
            if(v==available() && hash.equals(prefs.getString("digest",""))) {
                try {
                    verified();
                    prefs.edit().putLong("last",now).apply();
                    return;
                } catch(Exception damaged){file(v).delete();}
            }
            File target=file(v);
            if(!target.getParentFile().isDirectory() && !target.getParentFile().mkdirs())
                throw new IOException("Update directory unavailable");
            File temp=new File(target.getParentFile(),"incoming.apk");
            try{
                if(!manual && !enabled())return;
                try(OutputStream dest=new FileOutputStream(temp)){
                    transfer(new URL(BASE+"download/v"+name+"/SilgiNote.apk"),dest,32*1024*1024);
                }
                verify(temp,v,name,hash);
                if(!temp.renameTo(target))throw new IOException("Cannot store update");
                prefs.edit().putLong("version",v).putString("name",name).putString("digest",hash).apply();
            }finally{if(temp.exists())temp.delete();}
        } else if(v<=code(current)){
            long prior=prefs.getLong("version",0);
            if(prior>0 && prior<=code(current))file(prior).delete();
        }
        prefs.edit().putLong("last",now).apply();
    }
}
