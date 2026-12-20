import React from 'react';
import {
  Calendar,
  Check,
  CheckSquare,
  Edit3,
  GripVertical,
  HeartHandshake,
  MapPin,
  Play,
  Repeat,
  Square,
  Tag,
  Trash2,
} from 'lucide-react';
import type { Task } from '../types/vice';
import { useVice } from '../store/ViceContext';
import { WantedStars } from './WantedStars';
import { getTodayISO } from '../data/seedData';
import { formatAppreciationMessage } from '../utils/reputation';
import { RECURRENCE_OPTIONS } from '../utils/recurrence';

interface TaskCardProps {
  task: Task;
  onEdit: (task: Task) => void;
  onFocusOnMap: (task: Task) => void;
  onSelectTag?: (tag: string) => void;
  onDropReorder?: (sourceId: string, targetId: string) => void;
}

export const TaskCard: React.FC<TaskCardProps> = ({
  task,
  onEdit,
  onFocusOnMap,
  onSelectTag,
  onDropReorder,
}) => {
  const { state, toggleTaskComplete, toggleSubtask, deleteTask, startHeist } =
    useVice();

  const operation = state.operations.find((o) => o.id === task.operationId);
  const contact = task.contactId
    ? state.contacts.find((c) => c.id === task.contactId)
    : undefined;

  const today = getTodayISO();
  const isOverdue = !task.completed && Boolean(task.dueDate && task.dueDate < today);
  const isDueToday = task.dueDate === today;
  const completedSubtasks = task.subtasks.filter((s) => s.done).length;
  const recurrenceMeta =
    task.recurrence && task.recurrence !== 'none'
      ? RECURRENCE_OPTIONS.find((r) => r.id === task.recurrence)
      : undefined;

  return (
    <div
      draggable={!task.completed}
      onDragStart={(e) => {
        e.dataTransfer.setData('text/vice-task-id', task.id);
        e.dataTransfer.effectAllowed = 'move';
      }}
      onDragOver={(e) => {
        if (!task.completed && onDropReorder) {
          e.preventDefault();
        }
      }}
      onDrop={(e) => {
        if (!task.completed && onDropReorder) {
          e.preventDefault();
          const sourceId = e.dataTransfer.getData('text/vice-task-id');
          if (sourceId && sourceId !== task.id) {
            onDropReorder(sourceId, task.id);
          }
        }
      }}
      className={`group relative rounded-xl border p-4 transition-all ${
        task.completed
          ? 'border-white/5 bg-[#120b1f]/50 opacity-60'
          : 'border-white/10 bg-[#170f28]/90 hover:border-[#ff2e93]/45 hover:bg-[#1c1230] hover:shadow-[0_8px_28px_rgba(0,0,0,0.45)]'
      }`}
    >
      <div className="flex items-start gap-3">
        {/* Drag Handle */}
        {!task.completed && (
          <div
            className="mt-1 -ml-1.5 cursor-grab text-[#5a4e73] opacity-0 group-hover:opacity-100 active:cursor-grabbing transition-opacity"
            title="Drag to reorder or drop onto an Operation"
          >
            <GripVertical className="h-4 w-4" />
          </div>
        )}

        {/* Completion Ring */}
        <button
          onClick={() => toggleTaskComplete(task.id)}
          aria-label={task.completed ? 'Mark incomplete' : 'Complete mission'}
          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-all ${
            task.completed
              ? 'border-[#f5c542] bg-[#f5c542] text-black shadow-[0_0_12px_rgba(245,197,66,0.6)]'
              : task.priority === 1
              ? 'border-[#ff2a55] hover:bg-[#ff2a55]/25'
              : 'border-[#ff2e93]/70 hover:border-[#00f0ff] hover:bg-[#00f0ff]/15'
          }`}
        >
          {task.completed && <Check className="h-3.5 w-3.5 stroke-[3]" />}
        </button>

        {/* Main Content */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3
              className={`text-sm font-semibold leading-snug ${
                task.completed ? 'line-through text-[#8a7ca8]' : 'text-white'
              }`}
            >
              {task.title}
            </h3>

            <div className="flex items-center gap-2">
              <WantedStars priority={task.priority} size="sm" />
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                {!task.completed && (
                  <button
                    onClick={() => startHeist(task, 25)}
                    className="rounded p-1 text-[#00f0ff] hover:bg-[#00f0ff]/15"
                    title="Start 25m Focus Heist (+10 REP Bonus)"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                  </button>
                )}
                <button
                  onClick={() => onEdit(task)}
                  className="rounded p-1 text-[#9d8fb8] hover:bg-white/10 hover:text-white"
                  title="Edit mission"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => deleteTask(task.id)}
                  className="rounded p-1 text-[#9d8fb8] hover:bg-[#ff2a55]/15 hover:text-[#ff2a55]"
                  title="Delete / Abandon mission"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {task.notes && (
            <p className="mt-1 text-xs text-[#9d8fb8] line-clamp-2">{task.notes}</p>
          )}

          {/* Subtasks / Mission Objectives */}
          {task.subtasks.length > 0 && (
            <div className="mt-2.5 space-y-1 border-l border-white/10 pl-3">
              {task.subtasks.map((st) => (
                <button
                  key={st.id}
                  onClick={() => toggleSubtask(task.id, st.id)}
                  className="flex items-center gap-2 text-left text-xs text-[#c7bce0] hover:text-white"
                >
                  {st.done ? (
                    <CheckSquare className="h-3.5 w-3.5 shrink-0 text-[#00f0ff]" />
                  ) : (
                    <Square className="h-3.5 w-3.5 shrink-0 text-[#7c6e99]" />
                  )}
                  <span className={st.done ? 'line-through text-[#7c6e99]' : ''}>
                    {st.title}
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* Meta Chips Row */}
          <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px]">
            {/* Due Date */}
            {task.dueDate && (
              <span
                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono-hud ${
                  isOverdue
                    ? 'bg-[#ff2a55]/20 text-[#ff6b8b] border border-[#ff2a55]/40'
                    : isDueToday
                    ? 'bg-[#ff6b35]/20 text-[#ffb830] border border-[#ff6b35]/35'
                    : 'bg-white/5 text-[#9d8fb8] border border-white/10'
                }`}
              >
                <Calendar className="h-3 w-3" />
                {isDueToday ? 'TODAY' : task.dueDate}
                {task.dueTime ? ` • ${task.dueTime}` : ''}
              </span>
            )}

            {/* Recurrence Badge */}
            {recurrenceMeta && (
              <span className="inline-flex items-center gap-1 rounded-md border border-[#a855f7]/40 bg-[#a855f7]/15 px-2 py-0.5 font-mono-hud text-[10px] font-bold text-[#d8b4fe]">
                <Repeat className="h-3 w-3" />
                {recurrenceMeta.shortLabel}
              </span>
            )}

            {/* Operation Badge */}
            {operation && (
              <span className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[#d4c8eb]">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: operation.color }}
                />
                {operation.name}
              </span>
            )}

            {/* "X will appreciate this" Contact Badge */}
            {contact && (
              <span
                className="inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-medium"
                style={{
                  borderColor: `${contact.avatarColor}55`,
                  backgroundColor: `${contact.avatarColor}18`,
                  color: '#f7f4ff',
                }}
              >
                <HeartHandshake
                  className="h-3 w-3"
                  style={{ color: contact.avatarColor }}
                />
                <span>
                  {formatAppreciationMessage(
                    contact.name,
                    task.customAppreciationText
                  )}
                </span>
              </span>
            )}

            {/* Location Blip Button */}
            {task.location && (
              <button
                onClick={() => onFocusOnMap(task)}
                className="inline-flex items-center gap-1 rounded-md border border-[#00f0ff]/35 bg-[#00f0ff]/10 px-2 py-0.5 text-[#00f0ff] hover:bg-[#00f0ff]/20 transition-colors"
                title="View blip on Tactical Map"
              >
                <MapPin className="h-3 w-3" />
                <span className="max-w-[160px] truncate">{task.location.name}</span>
              </button>
            )}

            {/* Tags */}
            {(task.tags || []).map((tag) => (
              <button
                key={tag}
                onClick={() => onSelectTag?.(tag)}
                className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#0b0714]/70 px-1.5 py-0.5 font-mono-hud text-[10px] text-[#a596c2] hover:border-[#ff2e93]/50 hover:text-white transition-colors"
              >
                <Tag className="h-2.5 w-2.5 text-[#ff2e93]" />
                {tag}
              </button>
            ))}

            {task.subtasks.length > 0 && (
              <span className="font-mono-hud text-[10px] text-[#8a7ca8]">
                {completedSubtasks}/{task.subtasks.length} OBJ
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
