# AI Provider and Model Strategy

Goal: a broad, extensible ecosystem using adapters and truthful capability metadata. “All models” cannot be guaranteed because access depends on providers, credentials, terms, regions, compatibility and model lifecycle.

## Provider candidates

OpenAI, Anthropic, Gemini, Azure OpenAI, AWS Bedrock, Mistral, DeepSeek, xAI, Cohere, Groq, OpenRouter, Together AI, Fireworks AI, Perplexity, Hugging Face, Ollama, LM Studio, vLLM and custom OpenAI-compatible endpoints.

## Adapter contract

Normalize credential setup/validation, discovery when supported, chat/streaming, tool calls, structured outputs, embeddings, vision/audio/video capability, usage/pricing metadata, rate limits/retries, error types and provider health.

Capabilities must be provider/model-specific. Never display unsupported features as available.

## Model registry

Track provider/external ID/display name, modality, context/output limits, tool/structured-output/streaming support, lifecycle, pricing and discovery timestamp. Separate user-defined models from discovered catalogs.

## Routing

Policies may optimize task fit, quality, cost, latency, privacy, context, capability, availability and user preference. Explain automatic selections and allow overrides.

## Credentials

Masked setup, server-side validation, rotation/removal, never log values, clear connection/error status.

## MVP

Start with a small verified provider set plus custom OpenAI-compatible endpoint; expand through adapter contract and tested integrations.

