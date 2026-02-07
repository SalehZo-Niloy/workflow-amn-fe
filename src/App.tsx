import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Inbox } from './components/Inbox';
import { CaseDetail } from './components/CaseDetail';
import { WorkflowDesigner } from './components/designer/WorkflowDesigner';

function App() {
  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<Inbox />} />
          <Route path="/cases" element={<Inbox />} />
          <Route path="/cases/:id" element={<CaseDetail />} />
          <Route path="/designer" element={<WorkflowDesigner />} />
        </Routes>
      </Layout>
    </Router>
  );
}

export default App;
