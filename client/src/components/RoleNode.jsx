import { memo } from 'react';
import { Handle, Position } from 'reactflow';
import './RoleNode.css';

const RoleNode = ({ data, selected }) => {
  const { role, onEdit, onDelete } = data;
  
  // Color based on level
  const getGradient = (level) => {
    const gradients = [
      'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', // VC - Purple
      'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)', // MD - Pink
      'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)', // Level 2 - Blue
      'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)', // Level 3 - Green
      'linear-gradient(135deg, #fa709a 0%, #fee140 100%)', // Level 4 - Orange
    ];
    return gradients[level % gradients.length];
  };

  return (
    <div className={`role-node ${selected ? 'selected' : ''}`} style={{ background: getGradient(role.level) }}>
      <Handle
        type="target"
        position={Position.Top}
        className="role-node-handle"
      />
      
      <div className="role-node-content">
        <div className="role-node-header">
          <span className="role-designation">{role.designationName}</span>
          <div className="role-node-actions">
            <button 
              className="role-node-action-btn edit"
              onClick={(e) => {
                e.stopPropagation();
                onEdit();
              }}
              title="Edit Role"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
              </svg>
            </button>
            <button 
              className="role-node-action-btn delete"
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              title="Delete Role"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
              </svg>
            </button>
          </div>
        </div>
        
        <div className="role-node-details">
          <div className="role-detail-item">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
            </svg>
            <span>{role.institute}</span>
          </div>
          
          {role.reportsTo && role.reportsTo.length > 0 && (
            <div className="role-detail-item">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="8.5" cy="7" r="4" />
                <polyline points="17 11 19 13 23 9" />
              </svg>
              <span>Reports to {role.reportsTo.length}</span>
            </div>
          )}
        </div>
      </div>

      <Handle
        type="source"
        position={Position.Bottom}
        className="role-node-handle"
      />
    </div>
  );
};

export default memo(RoleNode);
