import ModelsPreview from './models-preview';
import ModelHubClient from './model-hub';

export const dynamic = 'force-dynamic';

export default function ModelsPage() {
  return process.env.PYTHON_MODEL_HUB_ENABLED === 'true' ? (
    <ModelHubClient
      preferencesEnabled={
        process.env.PYTHON_MODEL_HUB_PREFERENCES_ENABLED === 'true'
      }
    />
  ) : (
    <ModelsPreview />
  );
}
