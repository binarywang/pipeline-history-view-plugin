package io.jenkins.plugins.pipelinehistoryview;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.jenkinsci.plugins.workflow.actions.ThreadNameAction;
import org.jenkinsci.plugins.workflow.actions.TimingAction;
import org.jenkinsci.plugins.workflow.graph.BlockEndNode;
import org.jenkinsci.plugins.workflow.graph.BlockStartNode;
import org.jenkinsci.plugins.workflow.graph.FlowNode;
import org.jenkinsci.plugins.workflow.graphanalysis.DepthFirstScanner;
import org.jenkinsci.plugins.workflow.job.WorkflowRun;
import org.jenkinsci.plugins.workflow.pipelinegraphanalysis.StageChunkFinder;
import org.jenkinsci.plugins.workflow.pipelinegraphanalysis.StatusAndTiming;

final class StageTree {
    private StageTree() {}

    static List<Map<String, Object>> read(WorkflowRun run) {
        var execution = run.getExecution();
        if (execution == null) throw new IllegalStateException("Execution unavailable");
        var ends = new HashMap<String, FlowNode>();
        var successors = new HashMap<String, FlowNode>();
        var groups = new HashMap<String, List<Map<String, Object>>>();
        var starts = new ArrayList<BlockStartNode>();
        var finder = new StageChunkFinder();
        var scanner = new DepthFirstScanner();
        scanner.setup(execution.getCurrentHeads());
        for (FlowNode node : scanner) {
            if (node instanceof BlockEndNode<?> end) {
                ends.put(end.getStartNode().getId(), end);
            }
            for (var parent : node.getParents()) {
                if (parent instanceof BlockEndNode<?>) successors.put(parent.getId(), node);
            }
            if (node instanceof BlockStartNode start
                    && (start.getAction(ThreadNameAction.class) != null || finder.isChunkStart(start, null))) {
                starts.add(start);
                groups.put(start.getId(), new ArrayList<>());
            }
        }
        // Parallel traversal order depends on which branch finishes first.
        starts.sort(Comparator.comparingLong((FlowNode n) -> TimingAction.getStartTime(n))
                .thenComparing(FlowNode::getId));
        var roots = new ArrayList<Map<String, Object>>();
        long now = System.currentTimeMillis();
        for (var start : starts) {
            List<Map<String, Object>> siblings = roots;
            for (var outer : start.iterateEnclosingBlocks()) {
                if (groups.containsKey(outer.getId())) {
                    siblings = groups.get(outer.getId());
                    break;
                }
            }
            var branch = start.getAction(ThreadNameAction.class);
            var end = ends.get(start.getId());
            String status = end == null ? (run.isBuilding() ? "IN_PROGRESS" : "UNKNOWN")
                    : String.valueOf(StatusAndTiming.computeChunkStatus2(
                            run, null, start, end, successors.get(end.getId())));
            long begin = TimingAction.getStartTime(start);
            long finish = end == null ? now : TimingAction.getStartTime(end);
            siblings.add(Map.of(
                    "id", start.getId(),
                    "name", branch == null ? start.getDisplayName() : branch.getThreadName(),
                    "kind", branch == null ? "stage" : "branch",
                    "status", status,
                    "durationMillis", begin > 0 ? Math.max(0, finish - begin) : 0,
                    "children", groups.get(start.getId())));
        }
        return roots;
    }
}
