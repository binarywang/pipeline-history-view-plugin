package io.jenkins.plugins.pipelinehistoryview;

import hudson.Extension;
import hudson.model.Action;
import hudson.model.Item;
import java.util.Collection;
import java.util.List;
import jenkins.model.TransientActionFactory;
import org.jenkinsci.plugins.workflow.job.WorkflowJob;
import org.kohsuke.stapler.StaplerProxy;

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
