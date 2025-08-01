// ============================================================================
// NOTIFICATION UTILITIES
// ============================================================================
// Provides user notification functions using Builder.io's snackbar system
// These functions create contextual notifications with action buttons
// for various plugin states and workflows
// Features:
// - Responsive design (adapts to small screens)
// - Action buttons for user interactions
// - Automatic dismiss functionality
// ============================================================================

/** @jsx jsx */
import { jsx } from '@emotion/core';
import appState from '@builder.io/app-context';
import { Button } from '@material-ui/core';

// ============================================================================
// JOB MANAGEMENT NOTIFICATIONS
// ============================================================================

// Show notification when content is successfully added to a translation job
// Provides quick navigation to the job for further management and review
export function showJobNotification(jobId: string) {
  // Display success message with navigation action
  appState.snackBar.show(
    <div css={{ display: 'flex', alignItems: 'center' }}>Done!</div>,
    2000, // Auto-dismiss after 2 seconds
    // Action button with responsive styling
    <Button
      color="primary"
      css={{
        pointerEvents: 'auto', // Allow clicks even when snackbar is dismissing
        // Responsive design for mobile devices
        ...(appState.document.small && {
          width: 'calc(100vw - 90px)',
          marginRight: 45,
          marginTop: 10,
          marginBottom: 10,
        }),
      }}
      variant="contained"
      onClick={async () => {
        // Navigate to translation job details page
        appState.location.go(`/content/${jobId}`);
        appState.snackBar.open = false;
      }}
    >
      Go to job details
    </Button>
  );
}

// Show notification when content has been updated since translation was requested
// Allows users to update the translation request with new content changes
export function showOutdatedNotifications(callback: () => void) {
  // Display content update warning with action option
  appState.snackBar.show(
    <div css={{ display: 'flex', alignItems: 'center' }}>Content has new strings!</div>,
    6000, // Longer display time for important updates
    <Button
      color="primary"
      css={{
        pointerEvents: 'auto',
        ...(appState.document.small && {
          width: 'calc(100vw - 90px)',
          marginRight: 45,
          marginTop: 10,
          marginBottom: 10,
        }),
      }}
      variant="contained"
      onClick={async () => {
        callback();
        appState.snackBar.open = false;
      }}
    >
      Request an updated translation
    </Button>
  );
}

// ============================================================================
// CONFIGURATION NOTIFICATIONS
// ============================================================================

// Show notification when plugin configuration is incomplete or missing
// Prompts user to complete setup before using translation features
export function showConfigurationNotification(callback: () => void) {
  // Display configuration reminder with setup action
  appState.snackBar.show(
    <div css={{ display: 'flex', alignItems: 'center' }}>Please finish configuring Lokalise settings</div>,
    10000, // Long display time for important setup step
    <Button
      color="primary"
      css={{
        pointerEvents: 'auto',
        ...(appState.document.small && {
          width: 'calc(100vw - 90px)',
          marginRight: 45,
          marginTop: 10,
          marginBottom: 10,
        }),
      }}
      variant="contained"
      onClick={async () => {
        callback();
        appState.snackBar.open = false;
      }}
    >
      Configure
    </Button>
  );
}
