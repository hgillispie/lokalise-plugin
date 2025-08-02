// ============================================================================
// LOKALISE CONFIGURATION EDITOR COMPONENT
// ============================================================================
// Custom React component for translation job configuration forms
// This appears when users create/edit translation jobs in Builder.io
// Features:
// - Project selection dropdown (fetches from Lokalise)
// - Target language multi-select (based on selected project)
// - Real-time project data loading
// - MobX state management integration
// ============================================================================

/** @jsx jsx */
import { jsx } from '@emotion/core';
import { CustomReactEditorProps, fastClone } from './plugin-helpers';
import { observable, reaction, IReactionOptions, action } from 'mobx';
import React, { useEffect } from 'react';
import { useObserver, useLocalStore } from 'mobx-react';
import { Project, LokaliseApi } from './lokalise';
import {
  CircularProgress,
  Select,
  MenuItem,
  ListItemText,
  Checkbox,
  Typography,
} from '@material-ui/core';

// ============================================================================
// MOBX REACTION HOOK
// ============================================================================
// Custom hook for integrating MobX reactions with React component lifecycle
// This enables reactive updates when observable values change
function useReaction<T = any>(
  expression: () => T,
  effect: (value: T) => void,
  options: IReactionOptions<any, any> = { fireImmediately: true }
): void {
  useEffect(() => reaction(expression, effect, options), []);
}

interface Props extends CustomReactEditorProps {
  api: LokaliseApi;
}

// ============================================================================
// MAIN CONFIGURATION EDITOR COMPONENT
// ============================================================================
// Renders the project selection and language picker UI
// Used in translation job forms within Builder.io
export const LokaliseConfigurationEditor: React.FC<Props> = props => {
  // ==========================================================================
  // COMPONENT STATE MANAGEMENT
  // ==========================================================================
  // MobX local store for component state
  const store = useLocalStore(() => ({
    loading: false,
    projects: [] as any[],
    project: null as Project | null,
    filters: observable.map(props.value ? fastClone(props.value) : { project: '' }),
    targetLocales: [] as string[],
    catchError: (err: any) => {
      console.error('search error:', err);
      props.context.snackBar.show('There was an error searching for projects');
      return null;
    },
    // ========================================================================
    // SELECT ALL COMPUTED PROPERTIES
    // ========================================================================
    // Helper properties for "Select All" checkbox functionality
    get availableLanguages() {
      return this.project?.languages.filter(lang => 
        lang.lang_iso !== this.project?.base_language_iso
      ) || [];
    },
    get isAllSelected() {
      return this.targetLocales.length === this.availableLanguages.length && this.availableLanguages.length > 0;
    },
    get isSomeSelected() {
      return this.targetLocales.length > 0 && !this.isAllSelected;
    },
    // ========================================================================
    // PROJECT DATA FETCHING
    // ========================================================================
    // Fetch full project details when user selects a project
    // Updates available target languages based on project languages
    async fetchProject(projectId: string) {
      store.loading = true;
      this.project =
        (await props.api.getProject(projectId).catch(e => this.catchError(e)))?.project || null;
      // remove all target locales that are not in this project
      store.targetLocales = store.targetLocales.filter(locale =>
        this.project?.languages.find(lang => lang.lang_iso === locale)
      );
      store.setValue();
      store.loading = false;
    },
    setValue() {
      props.onChange({
        ...fastClone(store.filters),
        targetLocales: store.targetLocales,
      });
    },
  }));

  useEffect(() => {
    store.targetLocales = props.value?.get('targetLocales') || [];
  }, [props.value]);

  // ==========================================================================
  // REACTIVE PROJECT LOADING
  // ==========================================================================
  // Automatically fetch project details when project selection changes
  useReaction(
    () => store.filters.get('project'),
    projectId => {
      if (projectId) {
        store.fetchProject(projectId);
      } else {
        store.project = null;
      }
    }
  );

  // ==========================================================================
  // COMPONENT RENDER
  // ==========================================================================
  // Renders project selector and language picker with Material-UI components
  return useObserver(() => (
    <React.Fragment>
      <div css={{ marginBottom: 25, marginTop: 20 }}>
        <div
          css={{
            paddingLeft: 15,
            marginTop: 10,
            paddingBottom: 10,
            borderLeft: '1px solid #ccc',
          }}
        >
          {/* ============================================================ */}
          {/* PROJECT SELECTION DROPDOWN */}
          {/* Uses Builder.io's built-in commerce plugin editor system */}
          {/* Type 'LokaliseProject' triggers the project search integration */}
          {/* ============================================================ */}
          {props.renderEditor({
            object: store.filters,
            fields: [
              {
                name: 'project',
                type: 'LokaliseProject',
                helperText: 'Project choice determines available languages',
                required: true,
              },
            ],
          })}
        </div>
      </div>
      <div css={{ marginBottom: 25, marginTop: 20 }}>
        <div
          css={{
            paddingLeft: 15,
            marginTop: 10,
            paddingBottom: 10,
            borderLeft: '1px solid #ccc',
          }}
        >
          {/* ============================================================ */}
          {/* TARGET LANGUAGE MULTI-SELECT */}
          {/* Populated dynamically based on selected project */}
          {/* Excludes base language (source) from target options */}
          {/* ============================================================ */}
          <Typography>Target Languages*</Typography>
          {store.loading ? (
            <div css={{ textAlign: 'center' }}>
              <CircularProgress disableShrink size={20} />{' '}
            </div>
          ) : (
            <Select
              fullWidth
              value={store.targetLocales}
              placeholder="+ Add a language"
              renderValue={selected => (Array.isArray(selected) ? selected?.join(', ') : selected)}
              onChange={action(event => {
                if (event.target.value === 'select-all') {
                  // Handle "Select All" toggle
                  if (store.isAllSelected) {
                    // Deselect all languages
                    store.targetLocales = [];
                  } else {
                    // Select all available languages
                    store.targetLocales = store.availableLanguages.map(lang => lang.lang_iso);
                  }
                } else {
                  // Handle individual language selection
                  if (store.targetLocales.includes(event.target.value)) {
                    // remove
                    store.targetLocales = store.targetLocales.filter(
                      locale => locale !== event.target.value
                    );
                  } else {
                    store.targetLocales = [event.target.value, ...store.targetLocales];
                  }
                }
                store.setValue();
              })}
            >
              {store.project ? (
                [
                  // "Select All" option at the top
                  <MenuItem key="select-all" value="select-all">
                    <Checkbox
                      color="primary"
                      checked={store.isAllSelected}
                      indeterminate={store.isSomeSelected}
                    />
                    <ListItemText 
                      primary="Select All Languages" 
                      css={{ fontWeight: 'bold' }}
                    />
                  </MenuItem>,
                  // Divider for visual separation
                  <div key="divider" css={{ 
                    height: '1px', 
                    backgroundColor: '#e0e0e0', 
                    margin: '8px 16px' 
                  }} />,
                  // Individual language options
                  ...store.project.languages
                    .filter(lang => lang.lang_iso !== store.project?.base_language_iso) // exclude base language
                    .map(lang => (
                      <MenuItem key={lang.lang_iso} value={lang.lang_iso}>
                        <Checkbox
                          color="primary"
                          checked={store.targetLocales.includes(lang.lang_iso)}
                        />
                        <ListItemText primary={`${lang.lang_name} (${lang.lang_iso})`} />
                      </MenuItem>
                    ))
                ]
              ) : (
                <Typography>Pick a project first</Typography>
              )}
            </Select>
          )}
          <Typography css={{ marginBottom: 15, marginTop: 10 }} variant="caption">
            Pick from the list of available target languages
          </Typography>
        </div>
      </div>
    </React.Fragment>
  ));
};