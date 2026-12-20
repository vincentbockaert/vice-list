import React, { useMemo, useState } from 'react';
import { Filter, MapPin, Plus, Sparkles, Tag, X } from 'lucide-react';
import type { Task } from '../types/vice';
import { useVice } from '../store/ViceContext';
import { TaskCard } from './TaskCard';

interface TaskListProps {
  tasks: Task[];
  emptyTitle: string;
  emptySubtitle: string;
  onEditTask: (task: Task) => void;
  onFocusOnMap: (task: Task) => void;
  onOpenNewTask: () => void;
}

type SortMode = 'priority' | 'dueDate' | 'manual' | 'newest';

export const TaskList: React.FC<TaskListProps> = ({
  tasks,
  emptyTitle,
  emptySubtitle,
  onEditTask,
  onFocusOnMap,
  onOpenNewTask,
}) => {
  const { reorderTasks } = useVice();
  const [sortBy, setSortBy] = useState<SortMode>('priority');
  const [onlyWithLocation, setOnlyWithLocation] = useState(false);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [showCompleted, setShowCompleted] = useState(true);

  const availableTags = useMemo(() => {
    const set = new Set<string>();
    tasks.forEach((t) => (t.tags || []).forEach((tag) => set.add(tag)));
    return Array.from(set).sort();
  }, [tasks]);

  const { activeTasks, completedTasks } = useMemo(() => {
    let filtered = onlyWithLocation
      ? tasks.filter((t) => Boolean(t.location))
      : tasks;

    if (selectedTag) {
      filtered = filtered.filter((t) => (t.tags || []).includes(selectedTag));
    }

    const sorter = (a: Task, b: Task) => {
      if (sortBy === 'manual') {
        return (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
      }
      if (sortBy === 'priority') {
        if (a.priority !== b.priority) return a.priority - b.priority;
        return (a.dueDate || '9999-99-99').localeCompare(b.dueDate || '9999-99-99');
      }
      if (sortBy === 'dueDate') {
        return (a.dueDate || '9999-99-99').localeCompare(b.dueDate || '9999-99-99');
      }
      return b.createdAt.localeCompare(a.createdAt);
    };

    return {
      activeTasks: filtered.filter((t) => !t.completed).sort(sorter),
      completedTasks: filtered.filter((t) => t.completed).sort(sorter),
    };
  }, [tasks, sortBy, onlyWithLocation, selectedTag]);

  const handleDropReorder = (sourceId: string, targetId: string) => {
    setSortBy('manual');
    reorderTasks(sourceId, targetId);
  };

  return (
    <div className="mx-auto max-w-4xl px-6 py-6 pb-24">
      {/* Controls Bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#130c21] px-2.5 py-1.5 text-xs text-[#bfb4d6]">
            <Filter className="h-3.5 w-3.5 text-[#ff2e93]" />
            <span className="text-[#8a7ca8]">Sort:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortMode)}
              className="bg-transparent text-white focus:outline-none cursor-pointer"
            >
              <option value="priority" className="bg-[#130c21]">
                Wanted Level
              </option>
              <option value="dueDate" className="bg-[#130c21]">
                Due Date
              </option>
              <option value="manual" className="bg-[#130c21]">
                Manual (Drag)
              </option>
              <option value="newest" className="bg-[#130c21]">
                Newest
              </option>
            </select>
          </div>

          <button
            onClick={() => setOnlyWithLocation((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
              onlyWithLocation
                ? 'border-[#00f0ff]/60 bg-[#00f0ff]/15 text-[#00f0ff]'
                : 'border-white/10 bg-[#130c21] text-[#9d8fb8] hover:text-white'
            }`}
          >
            <MapPin className="h-3.5 w-3.5" />
            <span>Map Blips Only</span>
          </button>
        </div>

        <span className="font-mono-hud text-xs text-[#8a7ca8]">
          {activeTasks.length} ACTIVE • {completedTasks.length} PASSED
        </span>
      </div>

      {/* Tag Filter Strip */}
      {availableTags.length > 0 && (
        <div className="mb-5 flex flex-wrap items-center gap-1.5">
          <Tag className="h-3.5 w-3.5 text-[#8a7ca8] mr-1" />
          {availableTags.map((tag) => {
            const active = selectedTag === tag;
            return (
              <button
                key={tag}
                onClick={() => setSelectedTag(active ? null : tag)}
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono-hud text-[11px] transition-colors ${
                  active
                    ? 'border-[#ff2e93] bg-[#ff2e93]/20 text-white'
                    : 'border-white/10 bg-[#130c21]/80 text-[#9d8fb8] hover:border-white/25 hover:text-white'
                }`}
              >
                #{tag}
                {active && <X className="h-3 w-3" />}
              </button>
            );
          })}
        </div>
      )}

      {/* Active Missions */}
      {activeTasks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#ff2e93]/35 bg-[#130c21]/70 px-8 py-14 text-center">
          <Sparkles className="mx-auto h-9 w-9 text-[#ffb830] mb-3" />
          <h3 className="font-gta text-2xl tracking-wider text-white uppercase">
            {emptyTitle}
          </h3>
          <p className="mt-1 text-sm text-[#9d8fb8]">{emptySubtitle}</p>
          <button
            onClick={onOpenNewTask}
            className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-leonida-gradient px-4 py-2 text-xs font-bold uppercase tracking-wider text-black shadow-[0_0_20px_rgba(255,46,147,0.35)]"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            Create Mission
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {activeTasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onEdit={onEditTask}
              onFocusOnMap={onFocusOnMap}
              onSelectTag={(tag) =>
                setSelectedTag((prev) => (prev === tag ? null : tag))
              }
              onDropReorder={handleDropReorder}
            />
          ))}
        </div>
      )}

      {/* Completed Missions */}
      {completedTasks.length > 0 && (
        <div className="mt-8">
          <button
            onClick={() => setShowCompleted((v) => !v)}
            className="mb-3 flex items-center gap-2 font-mono-hud text-xs font-semibold uppercase tracking-[0.18em] text-[#8a7ca8] hover:text-white"
          >
            <span>{showCompleted ? '▼' : '▶'}</span>
            <span>MISSION PASSED ({completedTasks.length})</span>
          </button>
          {showCompleted && (
            <div className="space-y-2.5">
              {completedTasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onEdit={onEditTask}
                  onFocusOnMap={onFocusOnMap}
                  onSelectTag={(tag) =>
                    setSelectedTag((prev) => (prev === tag ? null : tag))
                  }
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
