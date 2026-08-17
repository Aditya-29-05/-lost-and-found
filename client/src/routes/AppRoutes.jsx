import React from 'react';
import { Routes, Route } from 'react-router-dom';
import HomePage from '../pages/HomePage';
import LoginPage from '../pages/LoginPage';
import RegisterPage from '../pages/RegisterPage';
import ItemsPage from '../pages/ItemsPage';
import CreateItemPage from '../pages/CreateItemPage';
import ItemDetailsPage from '../pages/ItemDetailsPage';
import DashboardPage from '../pages/DashboardPage';
import ProtectedRoute from './ProtectedRoute';

const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/items" element={<ItemsPage />} />

      {/* /items/create must be before /items/:id so "create" isn't matched as an :id */}
      <Route element={<ProtectedRoute />}>
        <Route path="/items/create" element={<CreateItemPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
      </Route>

      <Route path="/items/:id" element={<ItemDetailsPage />} />
    </Routes>
  );
};

export default AppRoutes;
