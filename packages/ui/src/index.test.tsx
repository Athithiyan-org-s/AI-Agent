import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import {
  Button,
  Badge,
  Card,
  Input,
  Spinner,
  Toast,
  Dialog,
  Tabs,
} from './index';
describe('UI', () => {
  it('renders basic components', () => {
    render(
      <>
        <Button>Go</Button>
        <Badge>Ready</Badge>
        <Card>content</Card>
        <Input aria-label="field" />
        <Spinner />
        <Toast message="Saved" />
      </>,
    );
    expect(screen.getByRole('button', { name: 'Go' })).toBeTruthy();
    expect(screen.getByLabelText('field')).toBeTruthy();
    expect(screen.getByText('content')).toBeTruthy();
  });
  it('dialog and tab accessible', () => {
    render(
      <>
        <Dialog open title="Test" onClose={() => {}}>
          body
        </Dialog>
        <Tabs
          tabs={[{ id: 'a', label: 'Alpha' }]}
          value="a"
          onChange={() => {}}
        />
      </>,
    );
    expect(screen.getByRole('dialog', { name: 'Test' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Alpha' })).toBeTruthy();
  });
});
