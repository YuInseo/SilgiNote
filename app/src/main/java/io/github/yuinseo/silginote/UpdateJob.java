package io.github.yuinseo.silginote;

import android.app.job.JobParameters;
import android.app.job.JobService;
import java.util.concurrent.Future;

public final class UpdateJob extends JobService {
    private Future<?> task;
    @Override public boolean onStartJob(JobParameters params) {
        task=Updates.worker.submit(()->{
            try{new Updates(this).check(false);}
            catch(Exception ignored){ /* Retry on next launch or scheduled check. */ }
            if(!Thread.currentThread().isInterrupted())jobFinished(params,false);
        });
        return true;
    }
    @Override public boolean onStopJob(JobParameters params){
        if(task!=null)task.cancel(true);
        return false;
    }
}
