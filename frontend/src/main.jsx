import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import Home from './component/Home';
import HomeItem from './component/HomeItem.jsx';
import SearchItem from './component/SearchItem.jsx';
import { store } from './store/store.js';
import { Provider } from "react-redux";
import InfoProduct from './component/InfoProduct.jsx';
import Addcart from './component/Addcart.jsx';
import Checkout from './component/Checkout.jsx';
import Login from './component/Login.jsx';
import Register from './component/Register.jsx';
import RoleWorkspace from './component/RoleWorkspace.jsx';
import SalesProducts from './component/SalesProducts.jsx';
import SalesRoleRequest from './component/SalesRoleRequest.jsx';
import AdminSalesRoleRequests from './component/AdminSalesRoleRequests.jsx';
import AdminDashboard from './component/AdminDashboard.jsx';
import { RequireRole, StorefrontAccess } from './component/RoleRoutes.jsx';
import { AuthProvider } from './context/AuthProvider.jsx';
import { ToastProvider } from './component/ToastProvider.jsx';
const router = createBrowserRouter([{
  path: '/',
  element: <App />,
  children: [
    {
      element: <StorefrontAccess />,
      children: [{
        path: "",
        element: <Home />,
        children: [{
          index: true,
          element: <HomeItem />
        }]
      },
      {
        element: <RequireRole allowedRoles={["user", "sales_person"]} />,
        children: [{
          path: "checkout",
          element: <Checkout />
        }]
      },
      {
        path: "searchitem",
        element: <SearchItem />
      },
      {
        path: "infoproduct",
        element: <InfoProduct />
      },
      {
        path: "addcart",
        element: <Addcart />
      }]
    },
    {
      path: "login",
      element: <Login />
    },
    {
      path: "register",
      element: <Register />
    },
    {
      element: <RequireRole allowedRoles={["user", "sales_person", "admin"]} />,
      children: [{
        path: "dashboard",
        element: <RoleWorkspace />
      }]
    },
    {
      element: <RequireRole allowedRoles={["sales_person"]} />,
      children: [{
        path: "sales/products",
        element: <SalesProducts />
      }]
    },
    {
      element: <RequireRole allowedRoles={["user"]} />,
      children: [{
        path: "sales-role-request",
        element: <SalesRoleRequest />
      }]
    },
    {
      element: <RequireRole allowedRoles={["admin"]} />,
      children: [{
        path: "admin",
        element: <AdminDashboard />
      }]
    },
    {
      element: <RequireRole allowedRoles={["admin"]} />,
      children: [{
        path: "admin/sales-role-requests",
        element: <AdminSalesRoleRequests />
      }]
    }
  ]
}])
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Provider store={store}>
      <AuthProvider>
        <ToastProvider>
          <RouterProvider router={router} />
        </ToastProvider>
      </AuthProvider>
    </Provider>
  </StrictMode>,
)
