import React from 'react';
import { FileText } from 'lucide-react';

const TermsPage = () => {
  return (
    <div className="page-container legal-page">
      <div className="card legal-card">
        <div className="legal-header">
          <FileText size={28} className="text-primary" />
          <h1>Terms & Conditions</h1>
          <p className="legal-date">Last Updated: March 2026</p>
        </div>

        <section className="legal-section">
          <h2>1. Acceptance of Terms</h2>
          <p>
            By creating an account or using the Lost & Found platform, you agree to comply with and be bound by these terms. If you disagree with any portion of these terms, please refrain from using the service.
          </p>
        </section>

        <section className="legal-section">
          <h2>2. User Accounts & Responsibilities</h2>
          <p>
            Users must provide accurate information when registering and submitting item reports. You are responsible for safeguarding your login credentials and for any activity conducted through your account.
          </p>
        </section>

        <section className="legal-section">
          <h2>3. Lost & Found Listings</h2>
          <p>
            When listing items, you agree that descriptions and photographs are truthful and represent actual items found or lost. Submitting fraudulent reports, deceptive claims, or attempting to claim items that do not belong to you is strictly prohibited and will result in account termination.
          </p>
        </section>

        <section className="legal-section">
          <h2>4. In-App Messaging & Safe Handover</h2>
          <p>
            Communications within our messaging system must remain respectful and relevant to item recovery. We advise all users to arrange physical item handovers in safe, well-lit, public locations (e.g., campus security desks or local transit offices). The platform does not take custody of items and is not liable for private exchanges.
          </p>
        </section>

        <section className="legal-section">
          <h2>5. Prohibited Conduct & Moderation</h2>
          <p>
            Users may not post offensive material, harass others, advertise unrelated commercial services, or spam listings. Administrators reserve the right to remove listings and ban accounts that violate community safety rules.
          </p>
        </section>

        <section className="legal-section">
          <h2>6. Limitation of Liability</h2>
          <p>
            Lost & Found is provided as a community utility on an "as is" basis. While we strive to facilitate successful reunions of lost property, we cannot guarantee that lost items will be found or returned intact.
          </p>
        </section>
      </div>
    </div>
  );
};

export default TermsPage;
