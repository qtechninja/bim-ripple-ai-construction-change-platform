import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import { ToastProvider } from './components/ui/Toast';
import Dashboard from './pages/Dashboard';
import UploadBIM from './pages/UploadBIM';
import Viewer3D from './pages/Viewer3D';
import ChangeReview from './pages/ChangeReview';
import ProjectManager from './pages/ProjectManager';
import ClientPortal from './pages/ClientPortal';

export default function App() {
  return (
    <ToastProvider>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/upload" element={<UploadBIM />} />
          <Route path="/viewer" element={<Viewer3D />} />
          <Route path="/changes" element={<ChangeReview />} />
          <Route path="/manager" element={<ProjectManager />} />
          <Route path="/portal" element={<ClientPortal />} />
        </Routes>
      </Layout>
    </ToastProvider>
  );
}
