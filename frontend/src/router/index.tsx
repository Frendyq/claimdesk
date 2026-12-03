import { createBrowserRouter } from 'react-router-dom';
import StaffRoute from './StaffRoute';
import PostLoginRedirect from './PostLoginRedirect';

// Public
import Landing from '../pages/public/Landing';
import ApplyForm from '../pages/public/ApplyForm';
import SuccessSubmit from '../pages/public/SuccessSubmit';

// Staff portal
import Dashboard from '../pages/staff/Dashboard';
import IncomingQueue from '../pages/staff/IncomingQueue';
import CasesList from '../pages/staff/CasesList';
import CaseDetail from '../pages/staff/CaseDetail';
import CaseCreate from '../pages/staff/CaseCreate';
import UsersManage from '../pages/staff/UsersManage';

// Client portal
import ClientCabinet from '../pages/client/ClientCabinet';
import ClientCaseView from '../pages/client/ClientCaseView';
import ClientProfile from '../pages/client/ClientProfile';

export const router = createBrowserRouter([
  // ── PUBLIC ──────────────────────────────────────────────────────────────────
  { path: '/', element: <Landing /> },
  { path: '/apply', element: <ApplyForm /> },
  { path: '/success', element: <SuccessSubmit /> },
  { path: '/auth/redirect', element: <PostLoginRedirect /> },

  // ── CLIENT CABINET ───────────────────────────────────────────────────────────
  { element: <StaffRoute allowClient />, children: [
      { path: '/client/cabinet',         element: <ClientCabinet /> },
      { path: '/client/cases/:id',       element: <ClientCaseView /> },
      { path: '/client/profile',         element: <ClientProfile /> },
    ]},

  // ── STAFF PORTAL ────────────────────────────────────────────────────────────
  { element: <StaffRoute />, children: [
      { path: '/staff/dashboard', element: <Dashboard /> },
      { path: '/staff/queue',     element: <IncomingQueue /> },
      { path: '/staff/cases',     element: <CasesList /> },
      { path: '/staff/cases/new', element: <CaseCreate /> },
      { path: '/staff/cases/:id', element: <CaseDetail /> },
      { path: '/staff/users',     element: <UsersManage /> },
    ]},
]);
