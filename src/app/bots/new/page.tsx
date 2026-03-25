'use client';

import BotWizard from '@/components/bots/BotWizard';

export default function NewBotPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>Create New Bot</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
          Configure and deploy a new automated trading bot
        </p>
      </div>
      <BotWizard />
    </div>
  );
}
