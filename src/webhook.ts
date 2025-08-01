import { LokaliseApi } from './lokalise';
import appState from '@builder.io/app-context';
import pkg from '../package.json';

export interface LokaliseWebhookPayload {
  event: string;
  project: {
    id: string;
    name: string;
  };
  user: {
    email: string;
    fullname: string;
  };
  created_at: string;
  translations?: Array<{
    key_id: number;
    language_iso: string;
    translation: string;
    is_reviewed: boolean;
    modified_at: string;
  }>;
  keys?: Array<{
    key_id: number;
    key_name: object;
    created_at: string;
  }>;
  task?: {
    task_id: number;
    title: string;
    status: string;
    progress: number;
    completed_at?: string;
  };
}

export class LokaliseWebhookHandler {
  private api: LokaliseApi;

  constructor() {
    this.api = new LokaliseApi();
  }

  async handleWebhook(payload: LokaliseWebhookPayload): Promise<void> {
    try {
      switch (payload.event) {
        case 'project.translation.updated':
          await this.handleTranslationUpdated(payload);
          break;
        case 'project.translation.proofread':
          await this.handleTranslationProofread(payload);
          break;
        case 'project.task.completed':
          await this.handleTaskCompleted(payload);
          break;
        case 'project.task.closed':
          await this.handleTaskClosed(payload);
          break;
        default:
          console.log(`Unhandled Lokalise webhook event: ${payload.event}`);
      }
    } catch (error) {
      console.error('Error handling Lokalise webhook:', error);
      throw error;
    }
  }

  private async handleTranslationUpdated(payload: LokaliseWebhookPayload): Promise<void> {
    if (!payload.translations) return;

    console.log(`Handling translation update for project ${payload.project.id}`);
    
    // Find all Builder translation jobs that reference this project
    const translationJobs = await this.findTranslationJobsByProject(payload.project.id);
    
    for (const job of translationJobs) {
      // Check if any of the updated translations belong to content in this job
      const updatedContentIds = await this.getContentIdsFromTranslations(payload.translations);
      const jobContentIds = this.getContentIdsFromJob(job);
      
      const hasRelevantUpdates = updatedContentIds.some(id => jobContentIds.includes(id));
      
      if (hasRelevantUpdates) {
        // Update the job status to indicate translations are ready
        await this.updateJobTranslationStatus(job, 'translations_updated');
        
        // Optionally auto-apply translations if configured
        const pluginSettings = appState.user.organization?.value?.settings?.plugins?.get(pkg.name);
        const autoApply = pluginSettings?.get('autoApplyTranslations');
        
        if (autoApply) {
          await this.api.applyTranslation(job.id, job.modelId);
        }
      }
    }
  }

  private async handleTranslationProofread(payload: LokaliseWebhookPayload): Promise<void> {
    if (!payload.translations) return;

    console.log(`Handling translation proofread for project ${payload.project.id}`);
    
    // Similar to translation updated, but mark as reviewed/approved
    const translationJobs = await this.findTranslationJobsByProject(payload.project.id);
    
    for (const job of translationJobs) {
      const updatedContentIds = await this.getContentIdsFromTranslations(payload.translations);
      const jobContentIds = this.getContentIdsFromJob(job);
      
      const hasRelevantUpdates = updatedContentIds.some(id => jobContentIds.includes(id));
      
      if (hasRelevantUpdates) {
        await this.updateJobTranslationStatus(job, 'translations_reviewed');
      }
    }
  }

  private async handleTaskCompleted(payload: LokaliseWebhookPayload): Promise<void> {
    if (!payload.task) return;

    console.log(`Handling task completion: ${payload.task.task_id} for project ${payload.project.id}`);
    
    // Find translation jobs that might be associated with this task
    const translationJobs = await this.findTranslationJobsByProject(payload.project.id);
    
    for (const job of translationJobs) {
      // Check if this task is related to content in the job
      const taskRelated = await this.isTaskRelatedToJob(payload.task.task_id, job);
      
      if (taskRelated) {
        await this.updateJobTranslationStatus(job, 'task_completed');
        
        // Notify users that the task is complete
        await this.notifyTaskCompletion(job, payload.task);
      }
    }
  }

  private async handleTaskClosed(payload: LokaliseWebhookPayload): Promise<void> {
    if (!payload.task) return;

    console.log(`Handling task closure: ${payload.task.task_id} for project ${payload.project.id}`);
    
    // Similar to task completed, but indicates final closure
    const translationJobs = await this.findTranslationJobsByProject(payload.project.id);
    
    for (const job of translationJobs) {
      const taskRelated = await this.isTaskRelatedToJob(payload.task.task_id, job);
      
      if (taskRelated) {
        await this.updateJobTranslationStatus(job, 'task_closed');
      }
    }
  }

  private async findTranslationJobsByProject(projectId: string): Promise<any[]> {
    // Query Builder for translation jobs that reference this Lokalise project
    try {
      const response = await fetch(
        `https://builder.io/api/v3/content/translation-job?apiKey=${appState.user.apiKey}&query.data.jobDetails.project=${projectId}`
      );
      const data = await response.json();
      return data.results || [];
    } catch (error) {
      console.error('Error fetching translation jobs:', error);
      return [];
    }
  }

  private async getContentIdsFromTranslations(translations: any[]): Promise<string[]> {
    // Extract Builder content IDs from Lokalise key names
    // Assumes key names follow pattern: {contentId}.{fieldPath}
    const contentIds = new Set<string>();
    
    translations.forEach(translation => {
      // Parse key name to extract content ID
      // This depends on how keys were created in extractContentForTranslation
      const keyName = typeof translation.key_name === 'object' 
        ? Object.values(translation.key_name)[0] 
        : translation.key_name;
      
      if (typeof keyName === 'string' && keyName.includes('.')) {
        const contentId = keyName.split('.')[0];
        contentIds.add(contentId);
      }
    });
    
    return Array.from(contentIds);
  }

  private getContentIdsFromJob(job: any): string[] {
    // Extract content IDs from a Builder translation job
    const entries = job.data?.entries || [];
    return entries.map((entry: any) => entry.content?.id).filter(Boolean);
  }

  private async updateJobTranslationStatus(job: any, status: string): Promise<void> {
    try {
      const updatedJob = {
        ...job,
        data: {
          ...job.data,
          translationStatus: status,
          lastUpdated: new Date().toISOString(),
        },
      };
      
      await appState.updateLatestDraft(updatedJob);
      console.log(`Updated job ${job.id} with status: ${status}`);
    } catch (error) {
      console.error('Error updating job status:', error);
    }
  }

  private async isTaskRelatedToJob(taskId: number, job: any): Promise<boolean> {
    // Check if a Lokalise task is related to a Builder translation job
    // This might involve checking task metadata or content keys
    try {
      const task = await this.api.getTask(taskId);
      // Implementation would depend on how tasks are structured
      // For now, assume any task in the same project is potentially related
      return true;
    } catch (error) {
      console.error('Error checking task relation:', error);
      return false;
    }
  }

  private async notifyTaskCompletion(job: any, task: any): Promise<void> {
    // Send notification to users about task completion
    const message = `Translation task "${task.title}" has been completed for job "${job.name}"`;
    
    // Use Builder's notification system
    if (appState.snackBar) {
      appState.snackBar.show(message);
    }
    
    console.log(`Task completion notification: ${message}`);
  }
}