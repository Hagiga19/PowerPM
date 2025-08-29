import React, { useState } from 'react';
import { Handle, Position } from 'reactflow';

const TaskNode = ({ data }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState(data.label);

  const handleDoubleClick = () => {
    setIsEditing(true);
  };

  const handleTitleChange = (e) => {
    setTitle(e.target.value);
  };

  const handleTitleBlur = () => {
    setIsEditing(false);
    if (data.onTitleUpdate) {
      data.onTitleUpdate(data.id, title);
    }
  };

  return (
    <div style={{
      background: '#fff',
      border: '1px solid #1a192b',
      borderRadius: '2px',
      padding: '10px',
      minWidth: '150px',
      textAlign: 'center',
    }}>
      <Handle type="target" position={Position.Top} />
      {isEditing ? (
        <input
          type="text"
          value={title}
          onChange={handleTitleChange}
          onBlur={handleTitleBlur}
          autoFocus
        />
      ) : (
        <div onDoubleClick={handleDoubleClick}>{data.label}</div>
      )}
      <div style={{ marginTop: '10px' }}>
        <button onClick={() => data.onAddChild(data.id)} style={{ fontSize: '10px', marginRight: '5px' }}>+</button>
        <button onClick={() => data.onDelete(data.id)} style={{ fontSize: '10px' }}>×</button>
      </div>
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
};

export default TaskNode;
