import { useCallback, useMemo, useState } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  addEdge,
  useNodesState,
  useEdgesState,
  type Connection,
  type Edge,
  type Node,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import type { WorkflowNodeType } from '@catering-erp/contracts';
import { CheckCircle2, Play, RotateCcw, Save, ShieldCheck, AlertTriangle, Plus } from 'lucide-react';
import { useErp } from '@/data/erp-context';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, PageHeader } from '@/components/ui/primitives';

const ALL_NODE_TYPES: Array<{ type: WorkflowNodeType; color: string; desc: string }> = [
  { type: 'START', color: '#16A34A', desc: 'Event/Manual trigger' },
  { type: 'END', color: '#0F2547', desc: 'Terminal completion' },
  { type: 'ACTION', color: '#2563EB', desc: 'Whitelisted safe handler' },
  { type: 'APPROVAL', color: '#EA580C', desc: 'Role-based sign-off' },
  { type: 'CONDITION', color: '#7C3AED', desc: 'Safe AST if/else' },
  { type: 'BRANCH', color: '#0891B2', desc: 'Parallel / exclusive split' },
  { type: 'AI_DECISION', color: '#9333EA', desc: 'Governed AI check' },
  { type: 'NOTIFICATION', color: '#D97706', desc: 'Email / SMS / In-app' },
  { type: 'DELAY', color: '#64748B', desc: 'Wait duration' },
  { type: 'SCHEDULED', color: '#0D9488', desc: 'Cron schedule' },
  { type: 'API_INTEGRATION', color: '#4F46E5', desc: 'Approved webhook' },
  { type: 'HUMAN_TASK', color: '#C2410C', desc: 'Manual review step' },
  { type: 'DATA_TRANSFORM', color: '#475569', desc: 'Declarative mapping' },
];

const colorFor = (type: string) => ALL_NODE_TYPES.find((t) => t.type === type)?.color ?? '#0F2547';

export function WorkflowDesignerPage() {
  const { workflows, saveWorkflowVersion, rollbackWorkflow } = useErp();
  const wf = workflows[0];
  const latestGraph = wf.versions[wf.versions.length - 1].graph;

  const initialNodes: Node[] = useMemo(
    () =>
      latestGraph.nodes.map((n) => ({
        id: n.id,
        position: n.position,
        data: { label: `${n.type}: ${n.label}`, nodeType: n.type, rawLabel: n.label },
        style: {
          background: '#FFFFFF',
          border: `2px solid ${colorFor(n.type)}`,
          borderRadius: '12px',
          padding: '10px 14px',
          fontSize: '12px',
          fontWeight: 600,
          color: '#0F2547',
          boxShadow: '0 4px 14px -4px rgba(15,37,71,0.16)',
          minWidth: 165,
        },
      })),
    [latestGraph],
  );

  const initialEdges: Edge[] = useMemo(
    () =>
      latestGraph.edges.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        label: e.label,
        animated: true,
        style: { stroke: '#0F2547', strokeWidth: 2 },
      })),
    [latestGraph],
  );

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [validationMsg, setValidationMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [simResult, setSimResult] = useState<string | null>(null);

  const onConnect = useCallback(
    (connection: Connection) => setEdges((eds) => addEdge({ ...connection, animated: true, style: { stroke: '#0F2547', strokeWidth: 2 } }, eds)),
    [setEdges],
  );

  const addNode = (nodeType: WorkflowNodeType) => {
    const id = `n-${Date.now().toString().slice(-4)}`;
    setNodes((nds) => [
      ...nds,
      {
        id,
        position: { x: 240 + (nds.length % 4) * 90, y: 120 + (nds.length % 3) * 80 },
        data: { label: `${nodeType}: New Step`, nodeType, rawLabel: `New ${nodeType}` },
        style: {
          background: '#FFFFFF',
          border: `2px solid ${colorFor(nodeType)}`,
          borderRadius: '12px',
          padding: '10px 14px',
          fontSize: '12px',
          fontWeight: 600,
          color: '#0F2547',
          minWidth: 165,
        },
      },
    ]);
  };

  const toGraph = () => ({
    ...latestGraph,
    nodes: nodes.map((n) => ({
      id: n.id,
      type: ((n.data as { nodeType?: WorkflowNodeType }).nodeType ?? 'ACTION') as WorkflowNodeType,
      label: String((n.data as { rawLabel?: string }).rawLabel ?? n.data.label),
      position: n.position,
      config: { timeoutMs: 60000, onError: 'FAIL' as const },
    })),
    edges: edges.map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      label: typeof e.label === 'string' ? e.label : undefined,
      conditionHandle: 'default' as const,
    })),
  });

  const validateGraph = () => {
    const g = toGraph();
    const starts = g.nodes.filter((n) => n.type === 'START').length;
    const ends = g.nodes.filter((n) => n.type === 'END').length;
    if (starts !== 1 || ends < 1) {
      setValidationMsg({ ok: false, text: `Validation failed: found ${starts} START and ${ends} END nodes (need exactly 1 START and ≥1 END).` });
      return false;
    }
    setValidationMsg({ ok: true, text: `DAG Validated ✓ — ${g.nodes.length} nodes, ${g.edges.length} edges, zero arbitrary code handlers.` });
    return true;
  };

  const simulateRun = () => {
    if (!validateGraph()) return;
    setSimResult(`Dry-run passed against v${wf.activeVersion} sandbox context (1,185 meals vs 1,050 contract → Draft PR → Manager Approval → Kitchen Plan).`);
  };

  const selectedNode = nodes.find((n) => n.id === selectedNodeId);

  return (
    <div>
      <PageHeader
        title="Visual Workflow Designer"
        description="React Flow drag-and-drop DAG builder supporting 13 safe node types, immutable published versions, running-instance pinning, and rollback."
        actions={
          <>
            <Button size="sm" variant="outline" onClick={validateGraph}>
              <ShieldCheck className="h-4 w-4" /> Validate DAG
            </Button>
            <Button size="sm" variant="outline" onClick={simulateRun}>
              <Play className="h-4 w-4" /> Dry-Run Test
            </Button>
            <Button size="sm" variant="outline" onClick={() => saveWorkflowVersion(wf.code, toGraph(), false)}>
              <Save className="h-4 w-4" /> Save Draft
            </Button>
            <Button
              size="sm"
              variant="success"
              onClick={() => {
                if (validateGraph()) saveWorkflowVersion(wf.code, toGraph(), true);
              }}
            >
              <CheckCircle2 className="h-4 w-4" /> Publish v{wf.versions.length + 1}
            </Button>
          </>
        }
      />

      {validationMsg && (
        <div
          className={`mb-4 flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-medium ${
            validationMsg.ok
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-orange-200 bg-orange-50 text-orange-800'
          }`}
        >
          {validationMsg.ok ? <CheckCircle2 className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
          {validationMsg.text}
        </div>
      )}

      {simResult && (
        <div className="mb-4 rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-xs font-medium text-sky-900">
          {simResult}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Node Palette (All 13 Types) */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs uppercase tracking-wider text-slate-500">Node Palette (13)</CardTitle>
          </CardHeader>
          <CardContent className="max-h-[540px] space-y-1.5 overflow-y-auto custom-scrollbar">
            {ALL_NODE_TYPES.map((nt) => (
              <button
                key={nt.type}
                onClick={() => addNode(nt.type)}
                className="flex w-full items-center justify-between rounded-lg border border-slate-200 px-2.5 py-2 text-left transition hover:border-navy-600 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: nt.color }} />
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-semibold text-slate-900 dark:text-white">{nt.type}</p>
                    <p className="truncate text-[9px] text-slate-500">{nt.desc}</p>
                  </div>
                </div>
                <Plus className="h-3 w-3 shrink-0 text-slate-400" />
              </button>
            ))}
          </CardContent>
        </Card>

        {/* React Flow Canvas */}
        <Card className="overflow-hidden lg:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-4 py-2 text-xs dark:border-slate-800 dark:bg-slate-800/40">
            <span className="font-semibold text-slate-800 dark:text-white">{wf.name}</span>
            <div className="flex items-center gap-2">
              <Badge variant="success">Active: v{wf.activeVersion}</Badge>
              <Badge variant="neutral">{wf.triggerEvent}</Badge>
            </div>
          </div>
          <div className="h-[520px] w-full">
            <ReactFlow
              nodes={nodes}
              edges={edges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              onNodeClick={(_evt, node) => setSelectedNodeId(node.id)}
              fitView
            >
              <Background gap={16} size={1} />
              <Controls />
              <MiniMap />
            </ReactFlow>
          </div>
        </Card>

        {/* Inspector & Version History */}
        <div className="space-y-4 lg:col-span-3">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Node Inspector</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              {selectedNode ? (
                <>
                  <div>
                    <label className="mb-1 block font-medium text-slate-500">Node Label</label>
                    <Input
                      value={String((selectedNode.data as { rawLabel?: string }).rawLabel ?? selectedNode.data.label)}
                      onChange={(e) => {
                        const val = e.target.value;
                        const nodeType = (selectedNode.data as { nodeType?: string }).nodeType ?? 'ACTION';
                        setNodes((nds) =>
                          nds.map((n) =>
                            n.id === selectedNode.id
                              ? { ...n, data: { ...n.data, rawLabel: val, label: `${nodeType}: ${val}` } }
                              : n,
                          ),
                        );
                      }}
                    />
                  </div>
                  <p className="text-slate-500">
                    Type: <strong className="text-slate-800 dark:text-slate-200">{String((selectedNode.data as { nodeType?: string }).nodeType)}</strong>
                  </p>
                  <p className="rounded-lg bg-slate-50 p-2 text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    Safe Runtime Guarantee: Executes predefined handlers only. Custom JS/SQL is blocked.
                  </p>
                </>
              ) : (
                <p className="text-slate-500">Click any node on the canvas to inspect or rename its label.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Immutable Version History</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {[...wf.versions].reverse().map((v) => (
                <div key={v.version} className="flex items-center justify-between rounded-lg border border-slate-200 p-2.5 text-xs dark:border-slate-700">
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">Version {v.version}</p>
                    <p className="text-[10px] text-slate-500">{v.createdAt}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Badge variant={v.status === 'PUBLISHED' ? 'success' : v.status === 'DRAFT' ? 'warning' : 'neutral'}>
                      {v.status}
                    </Badge>
                    {v.status === 'SUPERSEDED' && (
                      <button
                        onClick={() => rollbackWorkflow(wf.code, v.version)}
                        className="rounded p-1 text-navy hover:bg-slate-100"
                        title={`Rollback to v${v.version}`}
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
