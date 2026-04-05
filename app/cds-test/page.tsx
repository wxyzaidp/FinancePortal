"use client";

import { Button } from '@coinbase/cds-web/buttons';
import { Text } from '@coinbase/cds-web/typography/Text';
import Link from 'next/link';

export default function CDSTestPage() {
  return (
    <div style={{ padding: '40px', maxWidth: '600px', margin: '0 auto' }}>
      <Text font="title1" style={{ marginBottom: '16px' }}>
        CDS Installation Test
      </Text>

      <Text font="body" style={{ marginBottom: '24px' }}>
        This page verifies that Coinbase Design System is properly installed and working.
      </Text>

      <div style={{ display: 'flex', gap: '12px', marginBottom: '24px' }}>
        <Button>Primary Button</Button>
        <Button variant="secondary">Secondary Button</Button>
        <Button variant="tertiary">Tertiary Button</Button>
      </div>

      <Text font="label2" style={{ display: 'block', marginBottom: '16px' }}>
        If you can see styled buttons above, CDS is working correctly!
      </Text>

      <Link href="/" style={{ color: '#0052FF', textDecoration: 'underline' }}>
        ← Back to Dashboard
      </Link>
    </div>
  );
}
