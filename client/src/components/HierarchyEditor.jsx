import { useState, useEffect, useCallback } from 'react';
import ReactFlow, {
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  MarkerType,
  useReactFlow,
  ReactFlowProvider,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { hierarchyAPI } from '../services/api';
import ELK from 'elkjs/lib/elk.bundled.js';
import RoleNode from './RoleNode';
import RoleForm from './RoleForm';
import { toPng } from 'html-to-image';
import './HierarchyEditor.css';

const nodeTypes = {
  roleNode: RoleNode,
};

const HierarchyEditor = ({ hierarchy, purpose, onBack }) => {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [roles, setRoles] = useState([]);
  const [selectedRole, setSelectedRole] = useState(null);
  const [showRoleForm, setShowRoleForm] = useState(false);
  const [editingRole, setEditingRole] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showInstituteModal, setShowInstituteModal] = useState(false);
  const [selectedInstitute, setSelectedInstitute] = useState(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [saveStatus, setSaveStatus] = useState(null); // 'saving', 'saved', null
  const [hierarchyData, setHierarchyData] = useState(hierarchy);
  
  // Load hierarchy roles
  useEffect(() => {
    loadHierarchyRoles();
  }, [hierarchy._id]);
  
  // Check if we need to show institute selection modal
  useEffect(() => {
    if (roles.length === 2 && !selectedInstitute && !hierarchyData.selectedInstitute) {
      // After VC and MD are created, show institute selection
      setShowInstituteModal(true);
    }
  }, [roles.length, selectedInstitute, hierarchyData.selectedInstitute]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Don't trigger shortcuts when typing in input fields
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') {
        if (e.key === 'Escape') {
          e.target.blur();
        }
        return;
      }
      
      switch(e.key.toLowerCase()) {
        case 'n':
          // N - Add new role
          if (!showRoleForm) {
            e.preventDefault();
            handleAddRole();
          }
          break;
        case 'escape':
          // Escape - Close form or deselect
          if (showRoleForm) {
            handleCloseForm();
          } else if (selectedRole) {
            setSelectedRole(null);
          }
          break;
        case '/':
          // / - Focus search (if visible)
          e.preventDefault();
          const searchInput = document.querySelector('.search-bar input');
          if (searchInput) searchInput.focus();
          break;
        default:
          break;
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showRoleForm, selectedRole]);

  const loadHierarchyRoles = async () => {
    try {
      const response = await hierarchyAPI.getById(hierarchy._id);
      setRoles(response.data.roles);
      setHierarchyData(response.data.hierarchy);
      
      // Set selected institute if already saved
      if (response.data.hierarchy.description) {
        // Fix: Check for GNITC first (longer string) then GNIT
        const match = response.data.hierarchy.description.match(/Institute: (GNITC|GNIT)/);
        if (match) {
          setSelectedInstitute(match[1]);
        }
      }
      
      updateNodesAndEdges(response.data.roles);
    } catch (error) {
      console.error('Error loading roles:', error);
    }
  };
  
  const handleInstituteSelection = async (institute) => {
    try {
      // Save institute selection to hierarchy description
      await hierarchyAPI.update(hierarchy._id, {
        description: `Institute: ${institute}`
      });
      
      setSelectedInstitute(institute);
      setShowInstituteModal(false);
      
      // Reload hierarchy data
      await loadHierarchyRoles();
    } catch (error) {
      console.error('Error saving institute selection:', error);
      alert('Failed to save institute selection');
    }
  };

  // ELK Layout
  const getLayoutedElements = async (nodes, edges) => {
    const elk = new ELK();
    
    const graph = {
      id: 'root',
      layoutOptions: {
        'elk.algorithm': 'layered',
        'elk.direction': 'DOWN',
        'elk.spacing.nodeNode': '100',
        'elk.layered.spacing.nodeNodeBetweenLayers': '100',
        'elk.layered.spacing.edgeNodeBetweenLayers': '50',
      },
      children: nodes.map((node) => ({
        id: node.id,
        width: 250, // RoleNode width
        height: 150, // Approximate RoleNode height
      })),
      edges: edges.map((edge) => ({
        id: edge.id,
        sources: [edge.source],
        targets: [edge.target],
      })),
    };

    try {
      const layoutedGraph = await elk.layout(graph);
      
      const layoutedNodes = nodes.map((node) => {
        const layoutedNode = layoutedGraph.children.find((n) => n.id === node.id);
        return {
          ...node,
          position: {
            x: layoutedNode.x,
            y: layoutedNode.y,
          },
        };
      });
      
      return { nodes: layoutedNodes, edges };
    } catch (error) {
      console.error('ELK Layout failed:', error);
      return { nodes, edges };
    }
  };

  const updateNodesAndEdges = async (rolesData) => {
    // Create nodes
    let newNodes = rolesData.map((role) => ({
      id: role._id,
      type: 'roleNode',
      data: {
        role,
        onEdit: () => handleEditRole(role),
        onDelete: () => handleDeleteRole(role._id),
      },
      position: { x: 0, y: 0 }, // Initial position, will be computed by ELK
    }));

    // Create edges (connections)
    const newEdges = [];
    rolesData.forEach((role) => {
      if (role.reportsTo && role.reportsTo.length > 0) {
        role.reportsTo.forEach((reportToRole) => {
          newEdges.push({
            id: `${role._id}-${reportToRole._id || reportToRole}`,
            source: typeof reportToRole === 'object' ? reportToRole._id : reportToRole,
            target: role._id,
            type: 'smoothstep',
            animated: true,
            style: { stroke: '#8b5cf6', strokeWidth: 2 },
            markerEnd: {
              type: MarkerType.ArrowClosed,
              color: '#8b5cf6',
            },
          });
        });
      }
    });

    // Apply specific positioning logic:
    // If no positions saved in DB, OR if new node added, run Auto Layout
    // For now, let's always run auto-layout to ensure no overlaps
    const { nodes: layoutedNodes, edges: layoutedEdges } = await getLayoutedElements(newNodes, newEdges);

    setNodes(layoutedNodes);
    setEdges(layoutedEdges);
  };

  const handleAddRole = () => {
    setEditingRole(null);
    setShowRoleForm(true);
  };

  const handleEditRole = (role) => {
    setEditingRole(role);
    setShowRoleForm(true);
  };

  const handleCloseForm = () => {
    setShowRoleForm(false);
    setEditingRole(null);
  };

  const handleSaveRole = async (roleData) => {
    try {
      setLoading(true);
      
      if (editingRole) {
        // Update existing role
        await hierarchyAPI.updateRole(hierarchy._id, editingRole._id, roleData);
      } else {
        // Add new role
        await hierarchyAPI.addRole(hierarchy._id, roleData);
      }

      // Reload roles
      await loadHierarchyRoles();
      handleCloseForm();
    } catch (error) {
      console.error('Error saving role:', error);
      alert(error.response?.data?.error || 'Failed to save role');
    } finally {
      setLoading(false);
    }
  };

  // Print hierarchy with flowchart - Preview Mode with attractive design
  const handlePrint = async () => {
    const getInstituteName = (code) => {
      const names = {
        'GNITC': 'Guru Nanak Institutions Technical Campus',
        'GNIT': 'Guru Nanak Institute Of Technology',
        'All': 'Guru Nanak Institutions'
      };
      return names[code] || code;
    };
    
    const instituteName = getInstituteName(selectedInstitute || hierarchyData.selectedInstitute || 'All');
    
    const flowElement = document.querySelector('.react-flow');
    const viewportElement = document.querySelector('.react-flow__viewport');
    
    if (!flowElement || !viewportElement) {
      alert('Flowchart not found. Please wait for it to load.');
      return;
    }
    
    try {
      setSaveStatus('saving');
      
      // Hide action buttons
      const actionButtons = document.querySelectorAll('.role-node-actions');
      actionButtons.forEach(btn => btn.style.opacity = '0');
      
      // Calculate bounds of all nodes to fit entire diagram
      const nodesElements = document.querySelectorAll('.react-flow__node');
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      
      nodesElements.forEach(node => {
        const transform = node.style.transform;
        const match = transform.match(/translate\((-?[\d.]+)px,\s*(-?[\d.]+)px\)/);
        if (match) {
          const x = parseFloat(match[1]);
          const y = parseFloat(match[2]);
          const width = node.offsetWidth;
          const height = node.offsetHeight;
          minX = Math.min(minX, x);
          minY = Math.min(minY, y);
          maxX = Math.max(maxX, x + width);
          maxY = Math.max(maxY, y + height);
        }
      });
      
      // Calculate dimensions needed
      const padding = 60;
      const diagramWidth = maxX - minX + padding * 2;
      const diagramHeight = maxY - minY + padding * 2;
      
      // Get container size
      const containerWidth = flowElement.offsetWidth;
      const containerHeight = flowElement.offsetHeight;
      
      // Calculate scale to fit all nodes
      const scaleX = containerWidth / diagramWidth;
      const scaleY = containerHeight / diagramHeight;
      const scale = Math.min(scaleX, scaleY, 1); // Don't scale up, only down if needed
      
      // Calculate translation to center
      const translateX = (containerWidth - diagramWidth * scale) / 2 - (minX - padding) * scale;
      const translateY = (containerHeight - diagramHeight * scale) / 2 - (minY - padding) * scale;
      
      // Store original transform and apply new one
      const originalTransform = viewportElement.style.transform;
      viewportElement.style.transform = `translate(${translateX}px, ${translateY}px) scale(${scale})`;
      
      // Wait for reflow
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // Capture with white background - high quality for PDF
      const dataUrl = await toPng(flowElement, {
        backgroundColor: '#ffffff',
        quality: 1,
        pixelRatio: 4, // Higher resolution for crisp text when zoomed
        filter: (node) => {
          if (!node.classList) return true;
          if (node.classList.contains('react-flow__minimap')) return false;
          if (node.classList.contains('react-flow__controls')) return false;
          if (node.classList.contains('react-flow__background')) return false;
          return true;
        }
      });
      
      // Restore original transform and buttons
      viewportElement.style.transform = originalTransform;
      actionButtons.forEach(btn => btn.style.opacity = '');
      setSaveStatus(null);
      
      // Open preview window with print button
      const previewWindow = window.open('', '_blank');
      previewWindow.document.write(`<!DOCTYPE html>
<html>
<head>
  <title>Print Preview - ${hierarchyData.name}</title>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Inter', sans-serif; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); min-height: 100vh; padding: 20px; }
    .controls { position: fixed; top: 20px; right: 20px; display: flex; gap: 12px; z-index: 100; }
    .btn { display: flex; align-items: center; gap: 8px; padding: 14px 28px; border: none; border-radius: 12px; font-size: 15px; font-weight: 600; cursor: pointer; transition: all 0.2s; box-shadow: 0 4px 15px rgba(0,0,0,0.2); }
    .btn-print { background: linear-gradient(135deg, #10b981, #059669); color: white; }
    .btn-print:hover { transform: translateY(-2px); box-shadow: 0 8px 25px rgba(16,185,129,0.4); }
    .btn-close { background: white; color: #475569; }
    .btn-close:hover { background: #f1f5f9; }
    .badge { position: fixed; top: 20px; left: 20px; background: rgba(255,255,255,0.15); backdrop-filter: blur(10px); padding: 12px 24px; border-radius: 50px; color: white; font-size: 14px; }
    .page { max-width: 1400px; margin: 70px auto 20px; background: white; border-radius: 20px; box-shadow: 0 25px 80px rgba(0,0,0,0.3); overflow: hidden; }
    .header { display: flex; align-items: center; gap: 24px; padding: 28px 36px; background: linear-gradient(135deg, #fafbfc, #f1f5f9); border-bottom: 4px solid #c41e3a; }
    .logo { width: 80px; height: auto; }
    .header h1 { font-size: 26px; color: #c41e3a; margin-bottom: 6px; }
    .header h2 { font-size: 18px; color: #1e293b; margin-bottom: 10px; }
    .meta { display: flex; flex-wrap: wrap; gap: 20px; font-size: 13px; color: #64748b; }
    .meta-item { display: flex; align-items: center; gap: 8px; }
    .meta-item svg { width: 16px; height: 16px; }
    .body { padding: 28px; background: #f8fafc; }
    .chart { background: white; border-radius: 16px; padding: 20px; box-shadow: 0 4px 20px rgba(0,0,0,0.05); }
    .chart img { width: 100%; height: auto; }
    .footer { padding: 20px 36px; background: #f1f5f9; text-align: center; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0; }
    @media print {
      @page { size: landscape; margin: 8mm; }
      body { background: white; padding: 0; }
      .controls, .badge { display: none !important; }
      .page { margin: 0; box-shadow: none; border-radius: 0; max-width: 100%; }
      .body { padding: 16px; }
      body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    }
  </style>
</head>
<body>
  <div class="badge">📄 Print Preview - Review before printing</div>
  <div class="controls">
    <button class="btn btn-print" onclick="window.print()">🖨️ Print Now</button>
    <button class="btn btn-close" onclick="window.close()">✕ Close</button>
  </div>
  <div class="page">
    <div class="header">
      <img src="/logo.png" alt="Logo" class="logo" />
      <div>
        <h1>${instituteName}</h1>
        <h2>${hierarchyData.name}</h2>
        <div class="meta">
          <span class="meta-item"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>${roles.length} Roles</span>
          <span class="meta-item"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>Version ${hierarchyData.version}</span>
          <span class="meta-item"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>${hierarchyData.purpose === 'appraisal' ? 'Appraisal' : 'Reporting'} Hierarchy</span>
          <span class="meta-item" style="color:${hierarchyData.isActive ? '#10b981' : '#f59e0b'}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="${hierarchyData.isActive ? 'M9 12l2 2 4-4' : 'M12 8v4'}"/></svg>${hierarchyData.isActive ? 'Active' : 'Draft'}</span>
        </div>
      </div>
    </div>
    <div class="body"><div class="chart"><img src="${dataUrl}" alt="Flowchart" /></div></div>
    <div class="footer">Generated on ${new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })} • ${instituteName} • HR Portal</div>
  </div>
</body>
</html>`);
      previewWindow.document.close();
    } catch (error) {
      console.error('Print failed:', error);
      setSaveStatus(null);
      alert('Failed to capture flowchart. Try again.');
    }
  };

  // Confirmation Modal State
  const [confirmation, setConfirmation] = useState({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: null,
  });

  const handleDeleteRole = (roleId) => {
    setConfirmation({
      isOpen: true,
      title: 'Delete Role',
      message: 'Are you sure you want to delete this role? This action cannot be undone.',
      onConfirm: async () => {
        try {
          setLoading(true);
          await hierarchyAPI.deleteRole(hierarchy._id, roleId);
          await loadHierarchyRoles();
          setConfirmation({ isOpen: false, title: '', message: '', onConfirm: null });
        } catch (error) {
          console.error('Error deleting role:', error);
          alert(error.response?.data?.error || 'Failed to delete role');
        } finally {
          setLoading(false);
        }
      }
    });
  };

  const handleSaveChanges = async () => {
    try {
      setSaveStatus('saving');
      
      // Update all node positions
      const positionUpdates = nodes.map((node) => ({
        roleId: node.id,
        positionData: node.position,
      }));

      // Save each position
      for (const update of positionUpdates) {
        await hierarchyAPI.updateRole(hierarchy._id, update.roleId, {
          positionData: update.positionData,
        });
      }

      setSaveStatus('saved');
      setTimeout(() => setSaveStatus(null), 2000);
    } catch (error) {
      console.error('Error saving changes:', error);
      setSaveStatus(null);
      alert('Failed to save changes');
    }
  };

  const handleActivate = async () => {
    if (!confirm(`Activate this hierarchy for ${purpose}? This will replace the currently active hierarchy.`)) {
      return;
    }

    try {
      setLoading(true);
      await hierarchyAPI.activate(hierarchy._id);
      await loadHierarchyRoles();
      alert('Hierarchy activated successfully!');
    } catch (error) {
      console.error('Error activating hierarchy:', error);
      alert('Failed to activate hierarchy');
    } finally {
      setLoading(false);
    }
  };

  const handleNewVersion = async () => {
    if (!confirm('Create a new version of this hierarchy? All roles and connections will be copied.')) {
      return;
    }

    try {
      setLoading(true);
      const response = await hierarchyAPI.createNewVersion(hierarchy._id);
      // Redirect to new version
      setHierarchyData(response.data.hierarchy);
      await loadHierarchyRoles();
      alert(`New version ${response.data.hierarchy.version} created!`);
    } catch (error) {
      console.error('Error creating new version:', error);
      alert('Failed to create new version');
    } finally {
      setLoading(false);
    }
  };

  const onConnect = useCallback(
    (params) => setEdges((eds) => addEdge(params, eds)),
    [setEdges]
  );

  return (
    <div className="hierarchy-editor">
      {/* Top Bar */}
      <div className="hierarchy-editor-header">
        <div className="editor-header-left">
          <button className="back-btn" onClick={onBack}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
            Back
          </button>
          <div className="hierarchy-info">
            <h2>{hierarchyData.name}</h2>
            <div className="hierarchy-meta">
              <span className={`version-badge ${hierarchyData.isActive ? 'active' : ''}`}>
                {hierarchyData.isActive && '● '}
                v{hierarchyData.version}
              </span>
              <span className="role-count">{roles.length} roles</span>
            </div>
          </div>
        </div>

        <div className="editor-header-actions">
          <button className="btn-secondary" onClick={handleSaveChanges} disabled={saveStatus === 'saving'}>
            {saveStatus === 'saving' && (
              <svg className="spinner" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" opacity="0.25" />
                <path d="M4 12a8 8 0 018-8" stroke="currentColor" strokeWidth="4" />
              </svg>
            )}
            {saveStatus === 'saved' && '✓ Saved'}
            {!saveStatus && 'Save Changes'}
          </button>
          
          <button className="btn-secondary" onClick={() => loadHierarchyRoles()} title="Auto-arrange layout">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <path d="M3 9h18M9 21V9" />
            </svg>
            Re-Layout
          </button>
          
          <button className="btn-secondary" onClick={handlePrint} title="Print hierarchy">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="6 9 6 2 18 2 18 9" />
              <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
              <rect x="6" y="14" width="12" height="8" />
            </svg>
            Print
          </button>
          
          <button className="btn-secondary" onClick={handleNewVersion}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 11V6l5 5-5 5v-5z" />
            </svg>
            Save as New Version
          </button>

          {!hierarchyData.isActive && (
            <button className="btn-primary" onClick={handleActivate}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <path d="M8 12l2 2 4-4" />
              </svg>
              Activate
            </button>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="hierarchy-editor-content">
        {/* Left Sidebar */}
        <div className="hierarchy-sidebar" style={{ 
          width: sidebarCollapsed ? '0px' : '400px',
          borderRight: sidebarCollapsed ? 'none' : '1px solid #e2e8f0',
          overflow: 'hidden'
        }}>
          {showRoleForm ? (
            <div className="sidebar-form-container" style={{ height: '100%', overflow: 'hidden' }}>
              <RoleForm
                role={editingRole}
                existingRoles={roles}
                hierarchyId={hierarchy._id}
                selectedInstitute={selectedInstitute}
                onSave={handleSaveRole}
                onCancel={handleCloseForm}
                loading={loading}
              />
            </div>
          ) : (
            <>
              {/* Sidebar Header with Add Role and Collapse */}
              <div className="sidebar-header-row">
                <button className="add-role-btn" onClick={handleAddRole}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="8" x2="12" y2="16" />
                    <line x1="8" y1="12" x2="16" y2="12" />
                  </svg>
                  Add New Role
                </button>
                <button 
                  className="collapse-sidebar-btn" 
                  onClick={() => setSidebarCollapsed(true)}
                  title="Collapse sidebar"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M15 18l-6-6 6-6" />
                  </svg>
                </button>
              </div>

              <div className="roles-list">
                <h3>Roles ({roles.length})</h3>
                
                {/* Search Bar */}
                {roles.length > 3 && (
                  <div className="search-bar">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="11" cy="11" r="8" />
                      <path d="M21 21l-4.35-4.35" />
                    </svg>
                    <input
                      type="text"
                      placeholder="Search roles..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    {searchQuery && (
                      <button onClick={() => setSearchQuery('')} className="clear-search">
                        ×
                      </button>
                    )}
                  </div>
                )}
                
                {roles
                  .filter(role => 
                    role.designationName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    role.institute.toLowerCase().includes(searchQuery.toLowerCase())
                  )
                  .map(role => (
                  <div key={role._id} className="role-card">
                    <div className="role-color-bar" style={{ 
                      background: `hsl(${(roles.indexOf(role) * 360) / roles.length}, 70%, 60%)` 
                    }}></div>
                    <div className="role-info">
                      <h4>{role.designationName}</h4>
                      <span className="role-institute">{role.institute}</span>
                    </div>
                    <div className="role-actions">
                      <button onClick={() => handleEditRole(role)} title="Edit Role">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                        </svg>
                      </button>
                      <button onClick={() => handleDeleteRole(role._id)} title="Delete Role">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <polyline points="3 6 5 6 21 6" />
                          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                        </svg>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              
              {/* Keyboard Shortcuts Hint */}
              <div className="shortcuts-hint">
                <span><kbd>N</kbd> New Role</span>
                <span><kbd>/</kbd> Search</span>
                <span><kbd>Esc</kbd> Close</span>
              </div>
            </>
          )}
        </div>

        {/* Expand Sidebar Tab - Shows when collapsed */}
        {sidebarCollapsed && (
          <button 
            className="expand-sidebar-btn" 
            onClick={() => setSidebarCollapsed(false)}
            title="Expand sidebar"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 18l6-6-6-6" />
            </svg>
            <span className="expand-text">ROLES</span>
          </button>
        )}

        {/* Canvas */}
        <div className="hierarchy-canvas">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            nodeTypes={nodeTypes}
            fitView
            attributionPosition="bottom-left"
          >
            <Controls />
            <MiniMap
              style={{ backgroundColor: '#1a1a2e' }}
              nodeColor={(node) => {
                const level = node.data.role.level;
                const colors = ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981'];
                return colors[level % colors.length];
              }}
            />
            <Background variant="dots" gap={20} size={1} color="#333" />
          </ReactFlow>
        </div>
      </div>

      {loading && (
        <div className="loading-overlay-editor">
          <div className="loading-spinner"></div>
        </div>
      )}
      
      {/* Confirmation Modal */}
      {confirmation.isOpen && (
        <div className="loading-overlay-editor" style={{ zIndex: 2000 }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '20px',
            padding: '32px',
            maxWidth: '400px',
            textAlign: 'center',
            boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
            animation: 'slideUp 0.3s ease-out'
          }}>
            <div style={{
              width: '60px',
              height: '60px',
              margin: '0 auto 20px',
              background: '#fef2f2',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" style={{ width: '30px', height: '30px' }}>
                <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
              </svg>
            </div>
            
            <h3 style={{ fontSize: '1.25rem', fontWeight: '700', color: '#1e293b', marginBottom: '8px' }}>
              {confirmation.title}
            </h3>
            
            <p style={{ color: '#64748b', marginBottom: '32px', lineHeight: '1.5' }}>
              {confirmation.message}
            </p>
            
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
              <button
                onClick={() => setConfirmation({ isOpen: false, title: '', message: '', onConfirm: null })}
                style={{
                  padding: '12px 24px',
                  background: '#f1f5f9',
                  color: '#475569',
                  border: 'none',
                  borderRadius: '10px',
                  fontSize: '0.95rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                  transition: 'background 0.2s'
                }}
                onMouseOver={(e) => e.target.style.background = '#e2e8f0'}
                onMouseOut={(e) => e.target.style.background = '#f1f5f9'}
              >
                Cancel
              </button>
              <button
                onClick={confirmation.onConfirm}
                style={{
                  padding: '12px 24px',
                  background: '#ef4444',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '10px',
                  fontSize: '0.95rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(239, 68, 68, 0.3)',
                  transition: 'transform 0.2s'
                }}
                onMouseOver={(e) => e.target.style.transform = 'translateY(-2px)'}
                onMouseOut={(e) => e.target.style.transform = 'translateY(0)'}
              >
                Delete Role
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* Institute Selection Modal */}
      {showInstituteModal && (
        <div className="loading-overlay-editor">
          <div style={{
            background: '#ffffff',
            borderRadius: '20px',
            padding: '40px',
            maxWidth: '500px',
            textAlign: 'center',
            boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)'
          }}>
            <div style={{
              width: '80px',
              height: '80px',
              margin: '0 auto 24px',
              background: '#ffffff',
              border: '3px solid #667eea',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="#667eea" strokeWidth="2.5" style={{ width: '40px', height: '40px' }}>
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                <polyline points="9 22 9 12 15 12 15 22" />
              </svg>
            </div>
            
            <h2 style={{ fontSize: '1.8rem', fontWeight: '700', color: '#1e293b', marginBottom: '12px' }}>
              Select Institute
            </h2>
            <p style={{ color: '#64748b', marginBottom: '32px' }}>
              This selection will apply to all roles in this hierarchy (except VC and MD)
            </p>
            
            <div style={{ display: 'flex', gap: '16px', justifyContent: 'center' }}>
              <button
                onClick={() => handleInstituteSelection('GNIT')}
                style={{
                  flex: 1,
                  padding: '16px 24px',
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '12px',
                  fontSize: '1.1rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                  boxShadow: '0 4px 14px rgba(102, 126, 234, 0.4)',
                  transition: 'all 0.2s ease'
                }}
                onMouseOver={(e) => e.target.style.transform = 'translateY(-2px)'}
                onMouseOut={(e) => e.target.style.transform = 'translateY(0)'}
              >
                GNIT
              </button>
              <button
                onClick={() => handleInstituteSelection('GNITC')}
                style={{
                  flex: 1,
                  padding: '16px 24px',
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '12px',
                  fontSize: '1.1rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                  boxShadow: '0 4px 14px rgba(102, 126, 234, 0.4)',
                  transition: 'all 0.2s ease'
                }}
                onMouseOver={(e) => e.target.style.transform = 'translateY(-2px)'}
                onMouseOut={(e) => e.target.style.transform = 'translateY(0)'}
              >
                GNITC
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HierarchyEditor;
