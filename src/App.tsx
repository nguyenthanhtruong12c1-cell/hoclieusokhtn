import { LoginPage } from './components/auth/LoginPage';
import { ToastContainer } from './components/common/ToastContainer';
import { StudentWorkspace } from './components/student/StudentWorkspace';
import { TeacherWorkspace } from './components/teacher/TeacherWorkspace';
import { AppProvider, useApp } from './context/AppContext';

function RootRouter() {
  const { currentUser } = useApp();

  if (!currentUser) {
    return <LoginPage />;
  }

  if (currentUser.role === 'teacher') {
    return <TeacherWorkspace />;
  }

  return <StudentWorkspace />;
}

export default function App() {
  return (
    <AppProvider>
      <RootRouter />
      <ToastContainer />
    </AppProvider>
  );
}
