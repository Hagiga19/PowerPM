import React, { useState, useEffect, useCallback, useMemo } from 'react';
import axios from 'axios';
import ReactFlow, {
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
} from 'reactflow';
import 'reactflow/dist/style.css';
import TaskNode from './TaskNode';

const WbsView = () => {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [idea, setIdea] = useState('');

  const api = axios.create({
    baseURL: 'http://localhost:5000/api',
  });

  const handleDelete = async (nodeId) => {
    try {
      await api.delete(`/tasks/${nodeId}`);
      fetchTasks(); // Refresh
    } catch (error) {
      console.error('Failed to delete task', error);
    }
  };

  const handleAddChild = async (parentId) => {
    const title = prompt('Enter title for the new task:');
    if (!title) return;
    try {
      await api.post('/tasks', { title, parentId });
      fetchTasks(); // Refresh
    } catch (error) {
      console.error('Failed to add child task', error);
    }
  };

  const handleTitleUpdate = async (nodeId, newTitle) => {
    try {
      await api.put(`/tasks/${nodeId}`, { title: newTitle });
      fetchTasks(); // Refresh
    } catch (error) {
      console.error('Failed to update task title', error);
    }
  };

  const fetchTasks = async () => {
    try {
      const response = await api.get('/tasks');
      const tasks = response.data;

      // Basic auto-layout
      const initialNodes = tasks.map((task, i) => ({
        id: task._id,
        type: 'taskNode',
        data: {
          id: task._id,
          label: task.title,
          onDelete: handleDelete,
          onAddChild: handleAddChild,
          onTitleUpdate: handleTitleUpdate,
        },
        position: { x: Math.random() * 500, y: Math.random() * 500 }, // improved random layout
      }));

      const initialEdges = tasks
        .filter(task => task.parentId)
        .map(task => ({
          id: `e-${task.parentId}-${task._id}`,
          source: task.parentId,
          target: task._id,
          animated: true,
        }));

      setNodes(initialNodes);
      setEdges(initialEdges);
    } catch (error) {
      console.error('Failed to fetch tasks', error);
    }
  };

  const nodeTypes = useMemo(() => ({ taskNode: TaskNode }), []);

  useEffect(() => {
    fetchTasks();
  }, []);

  const onConnect = useCallback(
    (params) => {
      // Handle manual connection (e.g., to update parentId)
      const { source, target } = params;
      api.put(`/tasks/${target}`, { parentId: source })
         .then(() => fetchTasks())
         .catch(err => console.error("Failed to update parent", err));
      setEdges((eds) => addEdge(params, eds));
    },
    [api, setEdges]
  );

  const handleGeneratePlan = async (e) => {
    e.preventDefault();
    if (!idea.trim()) return;
    try {
      await api.post('/tasks/generate-plan', { idea });
      fetchTasks();
      setIdea('');
    } catch (error) {
      console.error('Failed to generate plan', error);
    }
  };

  return (
    <div style={{ height: '100vh', width: '100%' }}>
      <form onSubmit={handleGeneratePlan} style={{ padding: '10px', position: 'absolute', zIndex: 10, top: 10, left: 10, background: 'white', border: '1px solid #ddd', borderRadius: '5px' }}>
        <input
          type="text"
          value={idea}
          onChange={(e) => setIdea(e.target.value)}
          placeholder="Enter your project idea"
          style={{ width: '300px', padding: '8px' }}
        />
        <button type="submit" style={{ padding: '8px 12px', marginLeft: '10px' }}>
          Generate WBS
        </button>
      </form>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        nodeTypes={nodeTypes}
        fitView
      >
        <Controls />
        <MiniMap />
        <Background variant="dots" gap={12} size={1} />
      </ReactFlow>
    </div>
  );
};

export default WbsView;
