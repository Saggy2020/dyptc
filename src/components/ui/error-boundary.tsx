'use client';

import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { logger } from '@/lib/logger';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  title?: string;
  description?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/**
 * Reusable client React error boundary displaying a friendly recovery card on render failure.
 */
export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(error: Error, info: React.ErrorInfo): void {
    logger.error('Component ErrorBoundary caught render error', {
      message: error.message,
      componentStack: info.componentStack,
    });
  }

  override render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <Card className="my-4 border-red-200 bg-red-50/40 text-center">
          <CardContent className="space-y-3 py-6">
            <AlertTriangle className="mx-auto h-7 w-7 text-red-700" aria-hidden="true" />
            <h2 className="text-base font-bold text-secondary">
              {this.props.title ?? 'This section could not load cleanly'}
            </h2>
            <p className="text-xs text-muted-foreground">
              {this.props.description ??
                'Please retry this widget. Your saved profile and work history remain safe.'}
            </p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => this.setState({ hasError: false })}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reload Section
            </Button>
          </CardContent>
        </Card>
      );
    }
    return this.props.children;
  }
}
