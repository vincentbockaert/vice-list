import React, { useEffect, useMemo, useState } from 'react';
import { ViceProvider, useVice } from './store/ViceContext';
import type { NavView, Task, TaskLocation } from './types/vice';
import { Sidebar } from './components/Sidebar';
import { TopHudBar } from './components/TopHudBar';
import { TaskList } from './components/TaskList';
import { ViceMap } from './components/ViceMap';
import { CrewView } from './components/CrewView';
import { CharacterDetailView } from './components/CharacterDetailView';
import { StatsView } from './components/StatsView';
import { HeistTimerHud } from './components/HeistTimerHud';
import { TaskModal } from './components/TaskModal';
import { SettingsModal } from './components/SettingsModal';
import { HudOverlays } from './components/HudOverlays';
import { getTodayISO } from './data/seedData';

const ViceShell: React.FC = () => {
  const { state, undoLastAction } = useVice();
  const [activeView, setActiveView] = useState<NavView>('today');
  const [searchQuery, setSearchQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [draftLocation, setDraftLocation] = useState<TaskLocation | null>(null);
  const [focusedMapTaskId, setFocusedMapTaskId] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Global keyboard shortcuts: 'Q' -> New Mission, 'Ctrl+Z' -> Undo
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        undoLastAction();
        return;
      }
      if (e.key.toLowerCase() === 'q' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        setEditingTask(null);
        setDraftLocation(null);
        setModalOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undoLastAction]);

  const today = getTodayISO();

  const { viewTitle, viewSubtitle, filteredTasks, defaultOpId } = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch = (t: Task) => {
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        (t.notes || '').toLowerCase().includes(q) ||
        (t.location?.name || '').toLowerCase().includes(q)
      );
    };

    if (activeView === 'today') {
      return {
        viewTitle: "Today's Runs",
        subtitle: 'Active contracts due today or overdue across Leonida',
        viewSubtitle: 'Active contracts due today or overdue across Leonida',
        filteredTasks: state.tasks.filter(
          (t) => matchesSearch(t) && (t.dueDate ? t.dueDate <= today : false)
        ),
        defaultOpId: 'inbox',
      };
    }
    if (activeView === 'inbox') {
      return {
        viewTitle: 'Inbox',
        viewSubtitle: 'Unsorted leads waiting to be assigned to an operation',
        filteredTasks: state.tasks.filter(
          (t) => matchesSearch(t) && t.operationId === 'inbox'
        ),
        defaultOpId: 'inbox',
      };
    }
    if (activeView === 'upcoming') {
      return {
        viewTitle: 'Upcoming',
        viewSubtitle: 'Scheduled missions on the horizon',
        filteredTasks: state.tasks.filter(
          (t) => matchesSearch(t) && Boolean(t.dueDate && t.dueDate > today)
        ),
        defaultOpId: 'inbox',
      };
    }
    if (activeView === 'map') {
      return {
        viewTitle: 'Tactical Map',
        viewSubtitle: 'Live mission blips & neon GPS waypoint routing',
        filteredTasks: state.tasks.filter(matchesSearch),
        defaultOpId: 'inbox',
      };
    }
    if (activeView === 'crew') {
      return {
        viewTitle: 'Crew & Rep',
        viewSubtitle: 'Manage contacts, 4-phase bonds, and reputation history',
        filteredTasks: [],
        defaultOpId: 'inbox',
      };
    }
    if (activeView === 'stats') {
      return {
        viewTitle: 'Leonida Stats',
        viewSubtitle: 'Daily streaks, weekly Respect velocity, and crew analytics',
        filteredTasks: [],
        defaultOpId: 'inbox',
      };
    }
    if (activeView.startsWith('character:')) {
      const cid = activeView.replace('character:', '');
      const contact = state.contacts.find((c) => c.id === cid);
      return {
        viewTitle: contact ? `${contact.name} // Safehouse` : 'Character Dossier',
        viewSubtitle: contact
          ? `${contact.role} — Live 4-phase stance & local AI personality`
          : 'Character Safehouse',
        filteredTasks: [],
        defaultOpId: 'inbox',
      };
    }

    const opId = activeView.replace('operation:', '');
    const op = state.operations.find((o) => o.id === opId);
    return {
      viewTitle: op?.name || 'Operation',
      viewSubtitle: op?.description || 'Custom mission operation',
      filteredTasks: state.tasks.filter(
        (t) => matchesSearch(t) && t.operationId === opId
      ),
      defaultOpId: opId,
    };
  }, [activeView, searchQuery, state.tasks, state.operations, today]);

  const handleOpenNewTask = () => {
    setEditingTask(null);
    setDraftLocation(null);
    setModalOpen(true);
  };

  const handleEditTask = (task: Task) => {
    setEditingTask(task);
    setDraftLocation(null);
    setModalOpen(true);
  };

  const handleFocusOnMap = (task: Task) => {
    setFocusedMapTaskId(task.id);
    setActiveView('map');
  };

  const handleCreateTaskAtLocation = (loc: TaskLocation) => {
    setEditingTask(null);
    setDraftLocation(loc);
    setModalOpen(true);
  };

  return (
    <div className="vice-backdrop flex h-screen w-screen overflow-hidden text-[#f7f4ff]">
      <Sidebar activeView={activeView} onSelectView={setActiveView} />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <TopHudBar
          title={viewTitle}
          subtitle={viewSubtitle}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onOpenNewTask={handleOpenNewTask}
          onOpenSettings={() => setSettingsOpen(true)}
        />

        <main className="relative flex-1 overflow-y-auto">
          {activeView === 'map' ? (
            <ViceMap
              focusedTaskId={focusedMapTaskId}
              onEditTask={handleEditTask}
              onCreateTaskAtLocation={handleCreateTaskAtLocation}
            />
          ) : activeView === 'crew' ? (
            <CrewView
              onOpenCharacter={(cid) => setActiveView(`character:${cid}`)}
            />
          ) : activeView.startsWith('character:') ? (
            <CharacterDetailView
              contactId={activeView.replace('character:', '')}
              onBack={() => setActiveView('crew')}
              onEditTask={handleEditTask}
              onFocusOnMap={handleFocusOnMap}
            />
          ) : activeView === 'stats' ? (
            <StatsView />
          ) : (
            <TaskList
              tasks={filteredTasks}
              emptyTitle="Streets Are Clear"
              emptySubtitle="No active missions in this view. Launch a new one to keep the Respect flowing."
              onEditTask={handleEditTask}
              onFocusOnMap={handleFocusOnMap}
              onOpenNewTask={handleOpenNewTask}
            />
          )}
        </main>
      </div>

      {/* GTA 6 HUD Overlays + Active Heist Focus Timer */}
      <HudOverlays />
      <HeistTimerHud />

      {/* Modals */}
      {modalOpen && (
        <TaskModal
          existingTask={editingTask}
          defaultOperationId={defaultOpId}
          initialLocation={draftLocation}
          onClose={() => {
            setModalOpen(false);
            setEditingTask(null);
            setDraftLocation(null);
          }}
        />
      )}

      {settingsOpen && <SettingsModal onClose={() => setSettingsOpen(false)} />}
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <ViceProvider>
      <ViceShell />
    </ViceProvider>
  );
};

export default App;
