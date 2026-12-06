import { useEffect, useState } from 'react'
import { getTrack } from '../data/tracks'
import { completedCount } from '../lib/gates'
import { useCurrentProject, useWorkbench } from '../state/store'
import { BOARD_DEFS } from '../types'
import { ProjectSetup } from './ProjectSetup'
import { RightPanel } from './RightPanel'
import { Sidebar } from './Sidebar'
import { WorkbenchCanvas } from './WorkbenchCanvas'

export function AppShell() {
  const project = useCurrentProject()
  const projects = useWorkbench((s) => s.projects)
  const selectProject = useWorkbench((s) => s.selectProject)
  const closeProject = useWorkbench((s) => s.closeProject)
  const focusBoard = useWorkbench((s) => s.focusBoard)
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    if (project && creating) setCreating(false)
  }, [project, creating])

  if (!project || creating) {
    return <ProjectSetup onCancel={project ? () => setCreating(false) : undefined} />
  }

  const track = getTrack(project.track)
  const done = completedCount(project)

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <span className="logo">Moke</span>
          <div>
            <strong>内容生产工作台</strong>
            <span>无限画布 · 第一期骨架</span>
          </div>
        </div>
        <div className="topbar-project">
          <label className="sr-only" htmlFor="project-switch">
            切换项目
          </label>
          <select
            id="project-switch"
            value={project.id}
            onChange={(e) => selectProject(e.target.value)}
          >
            {projects.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}（{getTrack(item.track).name}）
              </option>
            ))}
          </select>
          <span className="pill">{track.name}</span>
          <span className="pill">{project.durationMin} 分钟</span>
          <span className="pill">
            {done}/{track.nodeCount} 完成
          </span>
        </div>
        <nav className="board-jump" aria-label="定位到画布板">
          {BOARD_DEFS.map((board) => (
            <button key={board.id} type="button" onClick={() => focusBoard(board.id, 'sidebar')}>
              {board.name}
            </button>
          ))}
        </nav>
        <div className="topbar-actions">
          <button type="button" className="btn slim" onClick={() => setCreating(true)}>
            新建项目
          </button>
          <button type="button" className="btn slim" onClick={() => closeProject()}>
            返回列表
          </button>
        </div>
      </header>
      <div className="workspace">
        <Sidebar />
        <WorkbenchCanvas />
        <RightPanel />
      </div>
    </div>
  )
}
