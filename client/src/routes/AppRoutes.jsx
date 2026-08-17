import React from 'react';
import { Routes, Route } from 'react-router-dom';
import HomePage from '../pages/HomePage';
import LoginPage from '../pages/LoginPage';
import RegisterPage from '../pages/RegisterPage';
import ItemsPage from '../pages/ItemsPage';
import CreateItemPage from '../pages/CreateItemPage';
import EditItemPage from '../pages/EditItemPage';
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

      {/*
        Protected routes that look like /items/... must come BEFORE /items/:id
        to prevent "create" and ":id/edit" being swallowed by the :id wildcard.
      */}
      <Route element={<ProtectedRoute />}>
        <Route path="/items/create" element={<CreateItemPage />} />
        <Route path="/items/:id/edit" element={<EditItemPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
      </Route>

      <Route path="/items/:id" element={<ItemDetailsPage />} />
    </Routes>
  );
};

export default AppRoutes;
