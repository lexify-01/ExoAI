import * as tf from '@tensorflow/tfjs';
import { supabase } from '../lib/supabase';
import type { PlanetFeatures } from './mlPredictor';

let model: tf.LayersModel | null = null;
let isTraining = false;
let isModelReady = false;

const FEATURE_MEANS = {
  period: 50,
  radius: 3,
  transit_depth: 500,
  transit_duration: 3,
  snr: 20,
  insolation_flux: 1,
  star_temp: 5500,
  star_radius: 1,
  star_mass: 1
};

const FEATURE_STDS = {
  period: 100,
  radius: 5,
  transit_depth: 1000,
  transit_duration: 5,
  snr: 30,
  insolation_flux: 10,
  star_temp: 1500,
  star_radius: 2,
  star_mass: 0.5
};

function normalizeFeatures(features: PlanetFeatures): number[] {
  const normalized: number[] = [];

  const keys: (keyof PlanetFeatures)[] = [
    'period', 'radius', 'transit_depth', 'transit_duration',
    'snr', 'insolation_flux', 'star_temp', 'star_radius', 'star_mass'
  ];

  for (const key of keys) {
    const value = features[key] ?? FEATURE_MEANS[key];
    const mean = FEATURE_MEANS[key];
    const std = FEATURE_STDS[key];
    normalized.push((value - mean) / std);
  }

  return normalized;
}

export async function initializeNeuralNetwork(): Promise<void> {
  if (model || isTraining) return;

  isTraining = true;

  try {
    model = tf.sequential({
      layers: [
        tf.layers.dense({
          inputShape: [9],
          units: 64,
          activation: 'relu',
          kernelInitializer: 'heNormal'
        }),
        tf.layers.dropout({ rate: 0.3 }),
        tf.layers.dense({
          units: 32,
          activation: 'relu',
          kernelInitializer: 'heNormal'
        }),
        tf.layers.dropout({ rate: 0.2 }),
        tf.layers.dense({
          units: 16,
          activation: 'relu',
          kernelInitializer: 'heNormal'
        }),
        tf.layers.dense({
          units: 3,
          activation: 'softmax'
        })
      ]
    });

    model.compile({
      optimizer: tf.train.adam(0.001),
      loss: 'categoricalCrossentropy',
      metrics: ['accuracy']
    });

    const trainingData = await loadTrainingData();

    if (trainingData.features.length > 0) {
      await trainModel(trainingData);
    }

    isModelReady = true;
  } catch (error) {
    console.error('Failed to initialize neural network:', error);
    model = null;
  } finally {
    isTraining = false;
  }
}

async function loadTrainingData(): Promise<{
  features: number[][];
  labels: number[][];
}> {
  try {
    const { data: keplerData, error } = await supabase
      .from('kepler_objects')
      .select('period, radius, transit_depth, transit_duration, snr, insolation_flux, star_temp, star_radius, star_mass, disposition')
      .not('disposition', 'is', null)
      .not('period', 'is', null)
      .not('radius', 'is', null)
      .limit(1000);

    if (error || !keplerData) {
      return { features: [], labels: [] };
    }

    const features: number[][] = [];
    const labels: number[][] = [];

    for (const planet of keplerData) {
      const feature: PlanetFeatures = {
        period: planet.period,
        radius: planet.radius,
        transit_depth: planet.transit_depth,
        transit_duration: planet.transit_duration,
        snr: planet.snr,
        insolation_flux: planet.insolation_flux,
        star_temp: planet.star_temp,
        star_radius: planet.star_radius,
        star_mass: planet.star_mass
      };

      const normalized = normalizeFeatures(feature);
      features.push(normalized);

      const disposition = planet.disposition.toUpperCase();
      if (disposition === 'CONFIRMED') {
        labels.push([1, 0, 0]);
      } else if (disposition === 'CANDIDATE') {
        labels.push([0, 1, 0]);
      } else {
        labels.push([0, 0, 1]);
      }
    }

    return { features, labels };
  } catch (error) {
    console.error('Error loading training data:', error);
    return { features: [], labels: [] };
  }
}

async function trainModel(trainingData: {
  features: number[][];
  labels: number[][];
}): Promise<void> {
  if (!model) return;

  const xs = tf.tensor2d(trainingData.features);
  const ys = tf.tensor2d(trainingData.labels);

  try {
    await model.fit(xs, ys, {
      epochs: 20,
      batchSize: 32,
      validationSplit: 0.2,
      shuffle: true,
      verbose: 0,
      callbacks: {
        onEpochEnd: (epoch, logs) => {
          if (epoch % 5 === 0) {
            console.log(`Epoch ${epoch}: loss = ${logs?.loss.toFixed(4)}, accuracy = ${logs?.acc.toFixed(4)}`);
          }
        }
      }
    });
  } finally {
    xs.dispose();
    ys.dispose();
  }
}

export async function predictWithNeuralNetwork(
  features: PlanetFeatures
): Promise<{
  prediction: 'CONFIRMED' | 'CANDIDATE' | 'FALSE POSITIVE';
  confidence: {
    confirmed: number;
    candidate: number;
    false_positive: number;
  };
}> {
  if (!model || !isModelReady) {
    await initializeNeuralNetwork();
  }

  if (!model) {
    throw new Error('Neural network not initialized');
  }

  const normalized = normalizeFeatures(features);
  const input = tf.tensor2d([normalized]);

  try {
    const prediction = model.predict(input) as tf.Tensor;
    const probabilities = await prediction.data();

    const maxIndex = probabilities.indexOf(Math.max(...Array.from(probabilities)));

    let predictionLabel: 'CONFIRMED' | 'CANDIDATE' | 'FALSE POSITIVE';
    if (maxIndex === 0) {
      predictionLabel = 'CONFIRMED';
    } else if (maxIndex === 1) {
      predictionLabel = 'CANDIDATE';
    } else {
      predictionLabel = 'FALSE POSITIVE';
    }

    return {
      prediction: predictionLabel,
      confidence: {
        confirmed: probabilities[0],
        candidate: probabilities[1],
        false_positive: probabilities[2]
      }
    };
  } finally {
    input.dispose();
  }
}

export function isNeuralNetworkReady(): boolean {
  return isModelReady && model !== null;
}
