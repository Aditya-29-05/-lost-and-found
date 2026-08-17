import React from 'react';
import { useParams } from 'react-router-dom';

const ItemDetailsPage = () => {
  const { id } = useParams();

  return (
    <div className="page-container">
      <div className="card">
        <h2>Item Details</h2>
        <p>Item ID: {id}</p>
        <p>Item details page placeholder.</p>
      </div>
    </div>
  );
};

export default ItemDetailsPage;
