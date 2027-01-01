import * as React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { Timeline, TimelineItem, TimelineTime } from '../timeline';
import { TimelineLayout } from '../timeline-layout';
import { Check, GitPullRequest, AlertTriangle } from 'lucide-react';
import type { TimelineElement } from '@/types';

const mockItems: TimelineElement[] = [
  {
    id: 1,
    date: '2024-01-01',
    title: 'Test Event',
    description: 'Test Description',
    icon: <Check />,
    status: 'completed',
    color: 'primary',
  },
  {
    id: 2,
    date: '2024-01-02',
    title: 'In Progress Event',
    description: 'Test Description 2',
    icon: <GitPullRequest />,
    status: 'in-progress',
    color: 'secondary',
  },
];

describe('TimelineTime', () => {
  it('renders date in ISO format by default', () => {
    const { container } = render(<TimelineTime date="2024-01-01" />);
    const timeElement = container.querySelector('time');
    expect(timeElement).toHaveAttribute('dateTime', '2024-01-01T00:00:00.000Z');
  });

  it('renders nothing instead of crashing on an invalid date', () => {
    const { container } = render(<TimelineTime date="not a date" />);
    const timeElement = container.querySelector('time');
    expect(timeElement).not.toHaveAttribute('dateTime');
    expect(timeElement).toBeEmptyDOMElement();
  });

  it('renders children if provided', () => {
    render(<TimelineTime date="2024-01-01">Custom Date</TimelineTime>);
    expect(screen.getByText('Custom Date')).toBeInTheDocument();
  });

  // jest.global-setup.js sets TZ=America/New_York, so these catch server/client drift.
  it('formats the same calendar day in every time zone', () => {
    render(<TimelineTime date="2024-01-01" />);
    expect(screen.getByText('Jan 01, 2024')).toBeInTheDocument();
  });

  it('reads a date-time string without an offset as UTC', () => {
    const { container } = render(<TimelineTime date="2024-01-01T23:30:00" />);
    expect(screen.getByText('Jan 01, 2024')).toBeInTheDocument();
    expect(container.querySelector('time')).toHaveAttribute('dateTime', '2024-01-01T23:30:00.000Z');
  });

  it('formats a UTC timestamp the same on a UTC server and a New York browser', () => {
    render(<TimelineTime date="2024-01-01T00:00:00Z" />);
    expect(screen.getByText('Jan 01, 2024')).toBeInTheDocument();
  });

  it('renders without throwing for an invalid date', () => {
    const { container } = render(<TimelineTime date="not-a-date" />);
    expect(container.querySelector('time')).not.toHaveAttribute('dateTime');
  });
});

describe('Timeline', () => {
  it('renders empty state when no items provided', () => {
    render(<Timeline />);
    expect(screen.getByText('No timeline items to display')).toBeInTheDocument();
  });

  it('renders timeline items correctly', () => {
    render(
      <Timeline>
        <TimelineItem
          date="2024-01-01"
          title="Test Event"
          description="Test Description"
          icon={<Check />}
          status="completed"
          iconColor="primary"
        />
      </Timeline>,
    );

    expect(screen.getByText('Test Event')).toBeInTheDocument();
    expect(screen.getByText('Test Description')).toBeInTheDocument();
    // Date-only strings must not shift a day in time zones west of UTC (jest runs in New York).
    expect(screen.getByText('Jan 01, 2024')).toHaveAttribute(
      'dateTime',
      '2024-01-01T00:00:00.000Z',
    );
  });

  it('colors the icon by status when no iconColor is given', () => {
    const { container } = render(
      <Timeline>
        <TimelineItem title="Done" status="completed" />
        <TimelineItem title="Later" status="pending" />
      </Timeline>,
    );

    const icons = container.querySelectorAll('.rounded-full.ring-8');
    expect(icons[0]).toHaveClass('bg-primary');
    expect(icons[1]).toHaveClass('bg-muted');
  });

  it.each([
    ['completed', 'Completed'],
    ['in-progress', 'In progress'],
    ['pending', 'Pending'],
  ] as const)('tells screen readers that an item is %s', (status, label) => {
    render(
      <Timeline>
        <TimelineItem title="Event" status={status} />
      </Timeline>,
    );

    expect(screen.getByText(label)).toHaveClass('sr-only');
  });

  it('adds no status text when status is not set', () => {
    render(<TimelineLayout items={[{ ...mockItems[0], status: undefined }]} />);

    expect(screen.queryByText('Completed')).not.toBeInTheDocument();
  });

  it.each([
    ['primary', 'bg-primary'],
    ['secondary', 'bg-secondary'],
    ['muted', 'bg-muted'],
    ['accent', 'bg-accent'],
    ['destructive', 'bg-destructive'],
  ] as const)(
    'applies %s connectorColor to the connector line',
    (connectorColor, expectedClass) => {
      const { container } = render(
        <Timeline>
          <TimelineItem title="Colored connector" connectorColor={connectorColor} />
          <TimelineItem title="Following event" />
        </Timeline>,
      );

      const connector = container.querySelector('.w-0\\.5');
      expect(connector).toBeInTheDocument();
      expect(connector).toHaveClass(expectedClass);
      expect(connector).not.toHaveClass('bg-border');
    },
  );

  it.each([
    ['completed', ['bg-primary'], ['bg-border']],
    ['pending', ['bg-border'], ['bg-muted']],
    ['in-progress', ['bg-gradient-to-b', 'from-primary', 'to-border'], ['to-muted', 'bg-border']],
  ] as const)(
    'keeps the %s status connector visible when no connectorColor is given',
    (status, expectedClasses, unexpectedClasses) => {
      const { container } = render(
        <Timeline>
          <TimelineItem title="Status connector" status={status} />
          <TimelineItem title="Following event" />
        </Timeline>,
      );

      const connector = container.querySelector('.w-0\\.5');
      expect(connector).toBeInTheDocument();
      expect(connector).toHaveClass(...expectedClasses);
      unexpectedClasses.forEach((unexpectedClass) => {
        expect(connector).not.toHaveClass(unexpectedClass);
      });
    },
  );

  it('renders loading state correctly', () => {
    render(
      <Timeline>
        <TimelineItem loading />
      </Timeline>,
    );

    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.getAllByRole('status')).toHaveLength(1);
    const loadingElements = document.querySelectorAll('.animate-pulse');
    expect(loadingElements.length).toBeGreaterThan(0);
  });

  it('renders error state correctly', () => {
    const errorMessage = 'Test error message';
    render(
      <Timeline>
        <TimelineItem
          error={errorMessage}
          title="Error Event"
          date="2024-01-01"
          icon={<AlertTriangle />}
        />
      </Timeline>,
    );

    expect(screen.getByText(errorMessage)).toBeInTheDocument();
    expect(screen.getByText('Error Event')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  it('applies size variants correctly', () => {
    const { container } = render(
      <Timeline size="lg">
        <TimelineItem date="2024-01-01" title="Test Event" />
      </Timeline>,
    );

    expect(container.firstChild).toHaveClass('gap-8');
  });

  it('handles different icon sizes', () => {
    const { container } = render(
      <Timeline iconsize="lg">
        <TimelineItem date="2024-01-01" title="Test Event" icon={<Check />} />
      </Timeline>,
    );

    const iconContainer = container.querySelector(
      '[class*="relative flex items-center justify-center rounded-full"]',
    );
    expect(iconContainer).toBeInTheDocument();
    expect(iconContainer).toHaveClass('h-12', 'w-12');
  });
});

describe('TimelineLayout', () => {
  it('renders all timeline items in reverse order', () => {
    render(<TimelineLayout items={mockItems} />);

    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent('In Progress Event');
    expect(items[1]).toHaveTextContent('Test Event');
  });

  it('puts only list items directly inside the list', () => {
    render(
      <TimelineLayout
        items={[
          ...mockItems,
          { ...mockItems[0], id: 3, loading: true },
          { ...mockItems[0], id: 4, error: 'Failed to load' },
        ]}
      />,
    );

    const children = Array.from(screen.getByLabelText('Timeline').children);
    expect(children.map((child) => child.tagName)).toEqual(['LI', 'LI', 'LI', 'LI']);
    // A role on the li itself would stop it counting as a list item
    expect(screen.getAllByRole('listitem')).toHaveLength(4);
  });

  it('applies custom colors correctly', () => {
    const { container } = render(
      <TimelineLayout
        items={mockItems.map((item) => ({ ...item, color: undefined }))}
        iconColor="accent"
        connectorColor="accent"
      />,
    );

    const iconContainer = container.querySelector('.bg-accent.text-accent-foreground');
    expect(iconContainer).toBeInTheDocument();
    expect(container.querySelector('.w-0\\.5')).toHaveClass('bg-accent');
  });

  it('accepts destructive connectorColor', () => {
    const { container } = render(
      <TimelineLayout
        items={mockItems.map((item) => ({ ...item, color: undefined }))}
        connectorColor="destructive"
      />,
    );

    expect(container.querySelector('.w-0\\.5')).toHaveClass('bg-destructive');
  });

  it('passes item status through to the icon', () => {
    const { container } = render(
      <TimelineLayout
        items={[{ id: 1, date: '2024-01-01', title: 'x', description: 'd', status: 'pending' }]}
      />,
    );

    expect(container.querySelector('.rounded-full.ring-8')).toHaveClass('bg-muted');
  });

  it('passes item loading and error states through', () => {
    render(
      <TimelineLayout
        items={[
          { id: 1, date: '2024-01-01', title: 'a', description: 'd', loading: true },
          { id: 2, date: '2024-01-02', title: 'b', description: 'd', error: 'Failed to load' },
        ]}
      />,
    );

    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Failed to load');
  });

  it('handles animation prop', () => {
    const { container } = render(<TimelineLayout items={mockItems} animate={false} />);

    const motionDivs = container.querySelectorAll('[style*="transform"]');
    expect(motionDivs.length).toBe(0);
  });

  it('renders with different sizes', () => {
    const { container } = render(<TimelineLayout items={mockItems} size="sm" />);

    expect(container.firstChild).toHaveClass('gap-4');
  });
});
