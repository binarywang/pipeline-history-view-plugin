package io.jenkins.plugins.pipelinehistoryview;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertSame;

import org.jenkinsci.plugins.workflow.job.WorkflowJob;
import org.junit.jupiter.api.Test;
import org.jvnet.hudson.test.JenkinsRule;
import org.jvnet.hudson.test.junit.jupiter.WithJenkins;

@WithJenkins
class PipelineViewTest {
    @Test
    void onlyPipelineJobsExposeHistory(JenkinsRule jenkins) throws Exception {
        WorkflowJob job = jenkins.createProject(WorkflowJob.class, "sample");
        PipelineView view = job.getAction(PipelineView.class);
        assertNotNull(view);
        assertSame(job, view.getJob());
        assertEquals("pipeline-history-view", view.getUrlName());
        assertNull(jenkins.createFreeStyleProject().getAction(PipelineView.class));
    }
}
