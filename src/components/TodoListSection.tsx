import { useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  CheckSquare,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type { TodoFilter, TodoItem, TodoPriority } from '../types/club';
import {
  BLUEPRINT_LIMITS,
  filterAndSortTodos,
  formatShortDayLabel,
} from '../utils/clubLogic';

interface TodoListSectionProps {
  todos: TodoItem[];
  todayKey: string;
  isCloudSynced: boolean;
  onAddTodo: (text: string, priority: TodoPriority, dueDate: string) => void;
  onToggleTodo: (todoId: string) => void;
  onUpdateTodo: (
    todoId: string,
    patch: Partial<Pick<TodoItem, 'text' | 'priority' | 'dueDate'>>,
  ) => void;
  onDeleteTodo: (todoId: string) => void;
  onClearCompleted: () => void;
}

const PRIORITY_STYLE: Record<
  TodoPriority,
  { label: string; dot: string; text: string }
> = {
  high: { label: 'High', dot: 'bg-[#e58b7b]', text: 'text-[#f0a292]' },
  medium: { label: 'Medium', dot: 'bg-[#e9be81]', text: 'text-[#e9be81]' },
  low: { label: 'Low', dot: 'bg-[#a7c9b6]', text: 'text-[#a7c9b6]' },
};

export function TodoListSection({
  todos,
  todayKey,
  isCloudSynced,
  onAddTodo,
  onToggleTodo,
  onUpdateTodo,
  onDeleteTodo,
  onClearCompleted,
}: TodoListSectionProps) {
  const [text, setText] = useState('');
  const [priority, setPriority] = useState<TodoPriority>('medium');
  const [dueDate, setDueDate] = useState('');
  const [filter, setFilter] = useState<TodoFilter>('all');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [editPriority, setEditPriority] = useState<TodoPriority>('medium');
  const [editDueDate, setEditDueDate] = useState('');

  const counts = useMemo(() => {
    const completed = todos.filter((t) => t.completed).length;
    return {
      all: todos.length,
      active: todos.length - completed,
      completed,
    };
  }, [todos]);

  const visibleTodos = useMemo(
    () => filterAndSortTodos(todos, filter),
    [todos, filter],
  );

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    onAddTodo(text, priority, dueDate);
    setText('');
    setDueDate('');
  };

  const startEditing = (item: TodoItem) => {
    setEditingId(item.id);
    setEditText(item.text);
    setEditPriority(item.priority);
    setEditDueDate(item.dueDate);
  };

  const saveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId || !editText.trim()) return;
    onUpdateTodo(editingId, {
      text: editText,
      priority: editPriority,
      dueDate: editDueDate,
    });
    setEditingId(null);
  };

  return (
    <section id="todos" className="study-card p-5 sm:p-7 scroll-mt-20">
      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
        <div className="flex items-start gap-3.5">
          <div className="icon-chip w-10 h-10 flex items-center justify-center shrink-0">
            <CheckSquare className="w-[18px] h-[18px]" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-[22px] sm:text-[23px] text-[#f4ece2] leading-snug">
              To-do list
            </h2>
            <p className="text-[13.5px] text-[#9aa8b8] mt-0.5">
              Keep your daily tasks close and check them off as you go.
            </p>
          </div>
        </div>

        {/* Filter tabs */}
        <div
          role="tablist"
          aria-label="Filter tasks"
          className="inline-flex items-center p-1 rounded-[10px] bg-[#131b26] border border-[#2d3a4b] self-start sm:self-auto"
        >
          {(['all', 'active', 'completed'] as TodoFilter[]).map((key) => {
            const active = filter === key;
            const label =
              key === 'all' ? 'All' : key === 'active' ? 'Active' : 'Completed';
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(key)}
                className={`btn-press px-3 py-1.5 rounded-[7px] text-[12.5px] font-medium cursor-pointer whitespace-nowrap tabular-nums ${
                  active
                    ? 'bg-[#2c3a4c] text-[#f4ece2]'
                    : 'text-[#9aa8b8] hover:text-[#f4ece2]'
                }`}
              >
                {label} <span className="opacity-70 ml-0.5">{counts[key]}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Add Task Form */}
      <form
        onSubmit={handleAdd}
        className="study-inner-card p-3.5 sm:p-4 mb-4 flex flex-col lg:flex-row gap-2.5 lg:items-center"
      >
        <input
          type="text"
          maxLength={BLUEPRINT_LIMITS.todoTextMax}
          aria-label="New task"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Add a task — e.g. Finish chapter 4 practice set"
          className="flex-1 rounded-[9px] bg-[#1b2533] border border-[#3d4c5b] px-3.5 py-2.5 text-[13.5px] text-[#f4ece2] placeholder:text-[#7c8c9e] focus:outline-none focus:border-[#e9be81]"
        />

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
          <select
            aria-label="Task priority"
            value={priority}
            onChange={(e) => setPriority(e.target.value as TodoPriority)}
            className="rounded-[9px] bg-[#1b2533] border border-[#3d4c5b] px-3 py-2.5 text-[13px] text-[#f4ece2] focus:outline-none focus:border-[#e9be81] cursor-pointer"
          >
            <option value="high">High priority</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          <input
            type="date"
            aria-label="Task due date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="rounded-[9px] bg-[#1b2533] border border-[#3d4c5b] px-3 py-2.5 text-[13px] text-[#c3cbd3] focus:outline-none focus:border-[#e9be81] tabular-nums"
          />

          <button
            type="submit"
            disabled={!text.trim()}
            className="btn-press inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-[9px] bg-[#e9be81] text-[#252323] text-[13.5px] font-semibold hover:bg-[#f2cc95] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4 stroke-[2.25]" aria-hidden="true" />
            <span>Add task</span>
          </button>
        </div>
      </form>

      {/* Task list */}
      {visibleTodos.length === 0 ? (
        <div className="study-inner-card px-5 py-9 text-center">
          <p className="text-[13.5px] text-[#9aa8b8]">
            {todos.length === 0
              ? 'No tasks yet. Add your first task above to stay organized.'
              : filter === 'active'
                ? 'All caught up — no active tasks left.'
                : 'No completed tasks yet.'}
          </p>
        </div>
      ) : (
        <ul className="space-y-2.5" aria-label="To-do tasks">
          {visibleTodos.map((item) => {
            const isEditing = editingId === item.id;
            const pStyle = PRIORITY_STYLE[item.priority];
            const isOverdue = Boolean(item.dueDate && !item.completed && item.dueDate < todayKey);
            const dueLabel = item.dueDate
              ? item.dueDate === todayKey
                ? 'Today'
                : (() => {
                    const { weekday, dayNum } = formatShortDayLabel(item.dueDate);
                    return `${weekday} ${dayNum}`;
                  })()
              : '';

            return (
              <li
                key={item.id}
                className="study-inner-card study-inner-card-lift px-4 py-3 animate-panel-reveal"
              >
                {isEditing ? (
                  <form
                    onSubmit={saveEdit}
                    className="flex flex-col sm:flex-row sm:items-center gap-2.5"
                  >
                    <input
                      type="text"
                      required
                      maxLength={BLUEPRINT_LIMITS.todoTextMax}
                      aria-label="Edit task text"
                      autoFocus
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                      className="flex-1 rounded-[8px] bg-[#1b2533] border border-[#e9be81]/70 px-3 py-1.5 text-[13.5px] text-[#f4ece2] focus:outline-none"
                    />
                    <select
                      aria-label="Edit task priority"
                      value={editPriority}
                      onChange={(e) => setEditPriority(e.target.value as TodoPriority)}
                      className="rounded-[8px] bg-[#1b2533] border border-[#3d4c5b] px-2.5 py-1.5 text-[12.5px] text-[#f4ece2] focus:outline-none focus:border-[#e9be81]"
                    >
                      <option value="high">High</option>
                      <option value="medium">Medium</option>
                      <option value="low">Low</option>
                    </select>
                    <input
                      type="date"
                      aria-label="Edit task due date"
                      value={editDueDate}
                      onChange={(e) => setEditDueDate(e.target.value)}
                      className="rounded-[8px] bg-[#1b2533] border border-[#3d4c5b] px-2.5 py-1.5 text-[12.5px] text-[#c3cbd3] focus:outline-none focus:border-[#e9be81] tabular-nums"
                    />
                    <div className="flex items-center gap-1.5">
                      <button
                        type="submit"
                        className="btn-press inline-flex items-center gap-1 px-3 py-1.5 rounded-[8px] bg-[#e9be81] text-[#252323] text-[12.5px] font-semibold hover:bg-[#f2cc95] cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                        <span>Save</span>
                      </button>
                      <button
                        type="button"
                        aria-label="Cancel edit"
                        onClick={() => setEditingId(null)}
                        className="btn-press p-1.5 rounded-[8px] border border-[#3d4c5b] text-[#9aa8b8] hover:text-[#f4ece2] hover:bg-[#1f2b3a] cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={item.completed}
                      aria-label={`Mark "${item.text}" as ${item.completed ? 'incomplete' : 'complete'}`}
                      onClick={() => onToggleTodo(item.id)}
                      className={`btn-press w-5 h-5 rounded-full shrink-0 inline-flex items-center justify-center border cursor-pointer ${
                        item.completed
                          ? 'bg-[#a7c9b6] border-[#a7c9b6] text-[#17261f]'
                          : 'border-[#4c5e73] hover:border-[#e9be81]'
                      }`}
                    >
                      {item.completed && <Check className="w-3 h-3 stroke-[2.75]" />}
                    </button>

                    <div
                      className="flex-1 min-w-0 cursor-pointer"
                      onDoubleClick={() => startEditing(item)}
                      title="Double-click to edit"
                    >
                      <p
                        className={`text-[14px] leading-snug break-words transition-colors ${
                          item.completed ? 'line-through text-[#7c8c9e]' : 'text-[#f4ece2]'
                        }`}
                      >
                        {item.text}
                      </p>
                      <div className="flex flex-wrap items-center gap-3 mt-1 text-[11.5px]">
                        <span className={`inline-flex items-center gap-1.5 ${pStyle.text}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${pStyle.dot}`} aria-hidden="true" />
                          <span>{pStyle.label}</span>
                        </span>
                        {dueLabel && (
                          <span
                            className={`inline-flex items-center gap-1 tabular-nums ${
                              isOverdue ? 'text-[#f0a292]' : 'text-[#9aa8b8]'
                            }`}
                          >
                            <Calendar className="w-3 h-3" aria-hidden="true" />
                            <span>{isOverdue ? `Overdue · ${dueLabel}` : dueLabel}</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        aria-label={`Edit task ${item.text}`}
                        onClick={() => startEditing(item)}
                        className="btn-press p-1.5 rounded-lg text-[#8d9cae] hover:text-[#e9be81] hover:bg-[#1f2b3a] cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete task ${item.text}`}
                        onClick={() => onDeleteTodo(item.id)}
                        className="btn-press p-1.5 rounded-lg text-[#8d9cae] hover:text-[#f0a292] hover:bg-[#1f2b3a] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {/* Footer status row */}
      <div className="flex flex-wrap items-center justify-between gap-3 mt-4 pt-3 border-t border-[#2d3a4b]/60 text-[12px] text-[#8d9cae]">
        <p className="tabular-nums">
          {counts.active} remaining · {counts.completed} completed —{' '}
          {isCloudSynced
            ? 'synced privately in your Firestore account.'
            : 'saved automatically on this device.'}
        </p>

        {counts.completed > 0 && (
          <button
            type="button"
            onClick={onClearCompleted}
            className="btn-press text-[12.5px] font-medium text-[#c3cbd3] hover:text-[#f0a292] underline underline-offset-4 cursor-pointer"
          >
            Clear completed
          </button>
        )}
      </div>
    </section>
  );
}
