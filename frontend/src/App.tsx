import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { NotFound } from './components/NotFound'
import { ProtectedRoute } from './components/ProtectedRoute'
import { RoleRoute } from './components/RoleRoute'
import { ToastProvider } from './components/ui/Toast'
import { AuthProvider } from './features/auth/AuthContext'
import { LoginPage } from './features/auth/LoginPage'
import { CategoriesPage } from './features/categories/CategoriesPage'
import { CustomersPage } from './features/customers/CustomersPage'
import { DashboardPage } from './features/dashboard/DashboardPage'
import { DebtsPage } from './features/debts/DebtsPage'
import { ProductsPage } from './features/products/ProductsPage'
import { PurchasesPage } from './features/purchases/PurchasesPage'
import { ReceiptPage } from './features/receipts/ReceiptPage'
import { ReportsPage } from './features/reports/ReportsPage'
import { SalesPage } from './features/sales/SalesPage'
import { SalesHistoryPage } from './features/sales-history/SalesHistoryPage'
import { StockAvailabilityPage } from './features/stock/StockAvailabilityPage'
import { SuppliersPage } from './features/suppliers/SuppliersPage'
import { UsersPage } from './features/users/UsersPage'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 30_000,
    },
  },
})

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Navigate to="/login" replace />} />
              <Route path="/login" element={<LoginPage />} />

              <Route element={<ProtectedRoute />}>
                <Route element={<Layout />}>
                  <Route element={<RoleRoute roles={['owner']} />}>
                    <Route path="dashboard" element={<DashboardPage />} />
                    <Route path="reports" element={<ReportsPage />} />
                    <Route path="debts" element={<DebtsPage />} />
                  </Route>

                  <Route element={<RoleRoute roles={['owner', 'admin']} />}>
                    <Route path="users" element={<UsersPage />} />
                    <Route path="products" element={<ProductsPage />} />
                    <Route path="stock" element={<StockAvailabilityPage />} />
                    <Route path="purchases" element={<PurchasesPage />} />
                    <Route path="categories" element={<CategoriesPage />} />
                    <Route path="suppliers" element={<SuppliersPage />} />
                  </Route>

                  <Route element={<RoleRoute roles={['cashier']} />}>
                    <Route path="sales" element={<SalesPage />} />
                    <Route path="receipts" element={<ReceiptPage />} />
                    <Route path="sales-history" element={<SalesHistoryPage />} />
                    <Route path="customers" element={<CustomersPage />} />
                  </Route>

                  <Route path="*" element={<NotFound />} />
                </Route>
              </Route>
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  )
}

export default App
