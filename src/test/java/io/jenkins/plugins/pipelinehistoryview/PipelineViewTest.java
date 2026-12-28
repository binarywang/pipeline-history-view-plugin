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
    void returnsNestedStagesAndDistinctBranches(JenkinsRule jenkins) throws Exception {
        var job = jenkins.createProject(WorkflowJob.class, "tree");
        job.setDefinition(new org.jenkinsci.plugins.workflow.cps.CpsFlowDefinition("""
                stage('Checks') {
                    parallel linux: { stage('Test') { return 'one' } },
                             mac: { stage('Test') { throw new RuntimeException('sample') } }
                }
                """, true));
        var run = jenkins.assertBuildStatus(hudson.model.Result.FAILURE, job.scheduleBuild2(0));
        var page = jenkins.createWebClient().goTo(
                job.getUrl() + "pipeline-history-view/tree?number=" + run.getNumber(), "application/json");
        var root = net.sf.json.JSONObject.fromObject(page.getWebResponse().getContentAsString())
                .getJSONArray("stages").getJSONObject(0);
        assertEquals("Checks", root.getString("name"));
        var branches = root.getJSONArray("children");
        assertEquals(2, branches.size());
        var names = new java.util.HashSet<String>();
        for (int i = 0; i < 2; i++) {
            var branch = branches.getJSONObject(i);
            assertEquals("branch", branch.getString("kind"));
            names.add(branch.getString("name"));
            var test = branch.getJSONArray("children").getJSONObject(0);
            assertEquals("Test", test.getString("name"));
            var node = run.getUrl() + "execution/node/" + test.getString("id") + "/wfapi/";
            jenkins.createWebClient().goTo(node + "describe", "application/json");
            jenkins.createWebClient().goTo(node + "log", "application/json");
            assertEquals(branch.getString("status"), test.getString("status"));
            assertEquals(branch.getString("name").equals("linux") ? "SUCCESS" : "FAILURE", test.getString("status"));
        }
        assertEquals(java.util.Set.of("linux", "mac"), names);
        jenkins.createWebClient().assertFails(job.getUrl() + "pipeline-history-view/tree?number=123", 404);
    }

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
