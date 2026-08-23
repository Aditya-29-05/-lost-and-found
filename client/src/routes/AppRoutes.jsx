import React from 'react';
import { Routes, Route } from 'react-router-dom';
import HomePage from '../pages/HomePage';
import LoginPage from '../pages/LoginPage';
import RegisterPage from '../pages/RegisterPage';
import ItemsPage from '../pages/ItemsPage';
import CreateItemPage from '../pages/CreateItemPage';
import EditItemPage from '../pages/EditItemPage';
import CreateClaimPage from '../pages/CreateClaimPage';
import ItemClaimsPage from '../pages/ItemClaimsPage';
import ItemDetailsPage from '../pages/ItemDetailsPage';
import DashboardPage from '../pages/DashboardPage';
import MessagesPage from '../pages/MessagesPage';
import ProtectedRoute from './ProtectedRoute';

const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/items" element={<ItemsPage />} />

      {/*
        Protected routes under /items/... must come BEFORE /items/:id
        to prevent "create", ":id/edit", ":id/claim", and ":id/claims"
        being swallowed by the wildcard.
      */}
      <Route element={<ProtectedRoute />}>
        <Route path="/items/create" element={<CreateItemPage />} />
        <Route path="/items/:id/edit" element={<EditItemPage />} />
        <Route path="/items/:id/claim" element={<CreateClaimPage />} />
        <Route path="/items/:id/claims" element={<ItemClaimsPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/messages" element={<MessagesPage />} />
        <Route path="/messages/:conversationId" element={<MessagesPage />} />
      </Route>

      <Route path="/items/:id" element={<ItemDetailsPage />} />
    </Routes>
  );
};

export default AppRoutes;
