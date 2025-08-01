/** @jsx jsx */
import { jsx } from '@emotion/core';
import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Typography,
  Box,
} from '@material-ui/core';
import appState from '@builder.io/app-context';
import pkg from '../package.json';

interface ConfigurationDialogProps {
  open: boolean;
  onClose: () => void;
  onSave: (config: { backendUrl: string; apiToken: string; projectId: string }) => void;
  currentConfig: {
    backendUrl?: string;
    apiToken?: string;
    projectId?: string;
  };
}

export function ConfigurationDialog({
  open,
  onClose,
  onSave,
  currentConfig,
}: ConfigurationDialogProps) {
  const [backendUrl, setBackendUrl] = useState(
    currentConfig.backendUrl || 'https://talented-delight-production.up.railway.app'
  );
  const [apiToken, setApiToken] = useState(currentConfig.apiToken || '');
  const [projectId, setProjectId] = useState(currentConfig.projectId || '');

  const handleSave = () => {
    onSave({ backendUrl, apiToken, projectId });
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        style: {
          borderRadius: 8,
        },
      }}
    >
      <DialogTitle>
        <Typography variant="h6" component="div">
          Configure Lokalise Settings
        </Typography>
      </DialogTitle>
      <DialogContent>
        <Box css={{ display: 'flex', flexDirection: 'column', gap: 16, paddingTop: 8 }}>
          <TextField
            label="Backend URL"
            value={backendUrl}
            onChange={(e) => setBackendUrl(e.target.value)}
            fullWidth
            required
            helperText="URL of your Lokalise backend API server (deployed on Railway or other platform)"
            variant="outlined"
          />
          <TextField
            label="API Token"
            value={apiToken}
            onChange={(e) => setApiToken(e.target.value)}
            fullWidth
            required
            helperText="Get your API token from Profile > API tokens in Lokalise dashboard"
            variant="outlined"
            type="password"
          />
          <TextField
            label="Project ID"
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            fullWidth
            required
            helperText="Your Lokalise project ID"
            variant="outlined"
          />
        </Box>
      </DialogContent>
      <DialogActions css={{ padding: '16px 24px' }}>
        <Button onClick={onClose} color="default">
          Cancel
        </Button>
        <Button
          onClick={handleSave}
          color="primary"
          variant="contained"
          disabled={!backendUrl || !apiToken || !projectId}
        >
          Save Configuration
        </Button>
      </DialogActions>
    </Dialog>
  );
}