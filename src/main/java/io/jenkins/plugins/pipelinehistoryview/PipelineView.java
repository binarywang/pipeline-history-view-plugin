package io.jenkins.plugins.pipelinehistoryview;

import hudson.Extension;
import hudson.model.Action;
import hudson.model.Item;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import jenkins.model.TransientActionFactory;
import org.jenkinsci.plugins.workflow.job.WorkflowJob;
import org.kohsuke.stapler.QueryParameter;
import org.kohsuke.stapler.StaplerProxy;
import org.kohsuke.stapler.StaplerResponse2;

public final class PipelineView implements Action, StaplerProxy {
    private final WorkflowJob job;

    private PipelineView(WorkflowJob job) {
        this.job = job;
    }

    public WorkflowJob getJob() {
        return job;
    }

    @Override
    public String getDisplayName() {
        return Messages.PipelineView_DisplayName();
    }

    @Override
    public String getUrlName() {
        return "pipeline-history-view";
    }

    @Override
    public String getIconFileName() {
        return "symbol-clock";
    }

    @Override
    public Object getTarget() {
        job.checkPermission(Item.READ);
        return this;
    }

    public void doTree(@QueryParameter int number, StaplerResponse2 rsp) throws java.io.IOException {
        job.checkPermission(Item.READ);
        var run = job.getBuildByNumber(number);
        if (run == null || run.getExecution() == null) {
            rsp.sendError(404);
            return;
        }
        var data = net.sf.json.JSONObject.fromObject(Map.of("stages", StageTree.read(run)));
        rsp.setContentType("application/json;charset=UTF-8");
        rsp.setHeader("Cache-Control", "no-store");
        data.write(rsp.getWriter());
    }

    @Extension
    public static final class Factory extends TransientActionFactory<WorkflowJob> {
        @Override
        public Class<WorkflowJob> type() {
            return WorkflowJob.class;
        }

        @Override
        public Collection<? extends Action> createFor(WorkflowJob job) {
            return List.of(new PipelineView(job));
        }
    }
}
