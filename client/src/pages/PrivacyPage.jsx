import React from 'react';
import { Shield } from 'lucide-react';

const PrivacyPage = () => {
  return (
    <div className="page-container legal-page">
      <div className="card legal-card">
        <div className="legal-header">
          <Shield size={28} className="text-primary" />
          <h1>Privacy Policy</h1>
          <p className="legal-date">Last Updated: March 2026</p>
        </div>

        <section className="legal-section">
          <h2>1. Information We Collect</h2>
          <p>
            Lost & Found is designed to help community members recover misplaced items. To provide this service, we collect:
          </p>
          <ul>
            <li><strong>Account Information:</strong> Name, email address, password hash, and optional profile picture/phone number when you register directly or authenticate via Google OAuth.</li>
            <li><strong>Item Reports:</strong> Title, description, category, approximate location, date, and uploaded photographs of lost or found articles.</li>
            <li><strong>Claim Information:</strong> Descriptions, identifying details, and optional proof images submitted to verify ownership of found articles.</li>
            <li><strong>Direct Communications:</strong> Chat messages exchanged between item finders and claimants within our messaging platform.</li>
          </ul>
        </section>

        <section className="legal-section">
          <h2>2. How Your Information Is Used</h2>
          <p>We use your information solely to facilitate item recovery:</p>
          <ul>
            <li>To display lost and found listings publicly to other community members.</li>
            <li>To allow finders and claimants to communicate and verify ownership.</li>
            <li>To deliver system notifications regarding claim status updates and chat activity.</li>
            <li>To detect abuse, fraud, or policy violations on the platform.</li>
          </ul>
        </section>

        <section className="legal-section">
          <h2>3. Image Storage & Third-Party Services</h2>
          <p>
            Photographs uploaded for items or claim verifications are securely stored using Cloudinary. Authentication via Google OAuth connects to Google APIs to verify identity. We do not sell, rent, or monetize your personal information to third parties or advertising brokers.
          </p>
        </section>

        <section className="legal-section">
          <h2>4. Data Retention & Deletion</h2>
          <p>
            You retain ownership of your submitted information. When you delete a listing or delete your account, associated listings and images are removed from active databases.
          </p>
        </section>

        <section className="legal-section">
          <h2>5. Contact Us</h2>
          <p>
            If you have questions about this Privacy Policy or wish to request data deletion, contact platform administrators through the community support channels.
          </p>
        </section>
      </div>
    </div>
  );
};

export default PrivacyPage;
