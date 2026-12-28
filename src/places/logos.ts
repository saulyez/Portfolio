import claude from '../logos/claude.svg'
import gemini from '../logos/gemini.svg'
import hermesAgent from '../logos/hermes-agent.svg'
import mcp from '../logos/mcp.svg'
import huggingface from '../logos/huggingface.svg'
import nvidia from '../logos/nvidia.svg'
import vllm from '../logos/vllm.svg'
import ollama from '../logos/ollama.svg'
import llamacpp from '../logos/llamacpp.svg'
import lmstudio from '../logos/lmstudio.svg'
import python from '../logos/python.svg'
import java from '../logos/java.svg'
import cLogo from '../logos/c.svg'
import cplusplus from '../logos/cplusplus.svg'
import javascript from '../logos/javascript.svg'
import haskell from '../logos/haskell.svg'
import tensorflow from '../logos/tensorflow.svg'
import keras from '../logos/keras.svg'
import pytorch from '../logos/pytorch.svg'
import scikitLearn from '../logos/scikit-learn.svg'
import pandas from '../logos/pandas.svg'
import numpy from '../logos/numpy.svg'
import postgresql from '../logos/postgresql.svg'
import mysql from '../logos/mysql.svg'
import sqlite from '../logos/sqlite.svg'
import googleCloud from '../logos/google-cloud.svg'
import aws from '../logos/aws.svg'
import azure from '../logos/azure.svg'
import cloudflare from '../logos/cloudflare.svg'
import react from '../logos/react.svg'
import fastapi from '../logos/fastapi.svg'
import docker from '../logos/docker.svg'
import jenkins from '../logos/jenkins.svg'
import git from '../logos/git.svg'
import linux from '../logos/linux.svg'

/**
 * Logos by the names used in SKILLS in content.ts. A tool that is missing here is only in the text list.
 *
 * Sourced from Devicon (MIT), Skill Icons (MIT, Linux), LobeHub Icons (MIT, AI marks), and ggml-org/llama-brand (llama.cpp).
 * Parts too dark to see on black are lightened. The logos belong to their owners.
 */
export const LOGOS: Record<string, string | undefined> = {
  'Claude Code': claude,
  'Gemini CLI': gemini,
  'Hermes Agent': hermesAgent,
  MCP: mcp,
  'Hugging Face': huggingface,
  'NVIDIA CUDA': nvidia,
  vLLM: vllm,
  Ollama: ollama,
  'llama.cpp': llamacpp,
  'LM Studio': lmstudio,
  Python: python,
  Java: java,
  C: cLogo,
  'C++': cplusplus,
  JavaScript: javascript,
  Haskell: haskell,
  TensorFlow: tensorflow,
  Keras: keras,
  PyTorch: pytorch,
  'scikit-learn': scikitLearn,
  pandas,
  NumPy: numpy,
  PostgreSQL: postgresql,
  MySQL: mysql,
  SQLite: sqlite,
  'Google Cloud': googleCloud,
  AWS: aws,
  Azure: azure,
  Cloudflare: cloudflare,
  React: react,
  FastAPI: fastapi,
  Docker: docker,
  Jenkins: jenkins,
  Git: git,
  Linux: linux,
}
