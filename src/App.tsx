/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { StudySpaceSection } from './components/StudySpaceSection';
import { TodoListSection } from './components/TodoListSection';
import { StreaksSection } from './components/StreaksSection';
import { ScheduleSection } from './components/ScheduleSection';
import { HabitClubSection } from './components/HabitClubSection';
import { StudyTipsAndFooter } from './components/StudyTipsAndFooter';
import { useClubStore } from './hooks/useClubStore';

function ShubhsWorldApp() {
  const club = useClubStore();
  const isCloudSynced = Boolean(club.user?.emailVerified);

  return (
    <div className="min-h-screen bg-[#0b0c0f] text-[#f2f3f5]">
      <Header />

      <main className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-4 space-y-6 animate-fade-up">
        <HeroSection />

        <StudySpaceSection
          todayLog={club.todayLog}
          isCloudSynced={isCloudSynced}
          user={club.user}
          isSigningIn={club.isSigningIn}
          authError={club.authError}
          onSignIn={club.handleSignIn}
          onSignOut={club.handleSignOut}
          onSessionComplete={club.recordCompletedSession}
          onUpdateTodayLog={club.updateTodayLogFields}
        />

        <TodoListSection
          todos={club.todos}
          todayKey={club.todayKey}
          isCloudSynced={isCloudSynced}
          onAddTodo={club.addTodo}
          onToggleTodo={club.toggleTodo}
          onUpdateTodo={club.updateTodo}
          onDeleteTodo={club.deleteTodo}
          onClearCompleted={club.clearCompletedTodos}
        />

        <StreaksSection
          dailyLogs={club.dailyLogs}
          isCloudSynced={isCloudSynced}
        />

        <ScheduleSection
          schedule={club.weeklySchedule}
          timezone={club.timezone}
          isAdmin={club.isAdmin}
          onChangeTimezone={club.setTimezone}
          onSaveSchedule={club.saveWeeklySchedule}
          onResetSchedule={club.resetWeeklySchedule}
        />

        <HabitClubSection
          todayKey={club.todayKey}
          currentUid={club.user?.emailVerified ? club.user.uid : null}
          isAdmin={club.isAdmin}
          publicLoading={club.publicLoading}
          habitEntries={club.habitEntries}
          personalHabits={club.personalHabits}
          onJoinChallenge={club.joinHabitChallenge}
          onToggleHabitCheckIn={club.toggleHabitCheckIn}
          onRemoveHabitEntry={club.removeHabitEntry}
          onAddPersonalHabit={club.addPersonalHabit}
          onTogglePersonalHabitDate={club.togglePersonalHabitDate}
          onDeletePersonalHabit={club.deletePersonalHabit}
        />

        <StudyTipsAndFooter />
      </main>

      {club.syncNotice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-[8px] bg-[#13151a] border border-[#c81e2c]/60 text-[13px] text-[#f2f3f5] shadow-2xl shadow-black/60 animate-toast-in"
        >
          {club.syncNotice}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ShubhsWorldApp />
    </ErrorBoundary>
  );
}
