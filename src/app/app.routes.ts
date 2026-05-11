import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/home/home.component').then(m => m.HomeComponent),
  },
  {
    path: 'models/cnn',
    loadComponent: () =>
      import('./features/cnn/cnn-model-page/cnn-model-page.component').then(
        m => m.CnnModelPageComponent
      ),
  },
  {
    path: 'models/rnn',
    loadComponent: () =>
      import('./features/rnn/rnn-model-page/rnn-model-page.component').then(
        m => m.RnnModelPageComponent
      ),
  },
  {
    path: 'models/transformer',
    loadComponent: () =>
      import(
        './features/transformer/transformer-model-page/transformer-model-page.component'
      ).then(m => m.TransformerModelPageComponent),
  },
  {
    path: 'models/gan',
    loadComponent: () =>
      import('./features/gan/gan-model-page/gan-model-page.component').then(
        m => m.GanModelPageComponent
      ),
  },
  {
    path: 'models/autoencoder',
    loadComponent: () =>
      import(
        './features/autoencoder/autoencoder-model-page/autoencoder-model-page.component'
      ).then(m => m.AutoencoderModelPageComponent),
  },
  {
    path: 'playground/cnn',
    loadComponent: () =>
      import('./features/cnn/cnn-playground/cnn-playground.component').then(
        m => m.CnnPlaygroundComponent
      ),
  },
  {
    path: 'playground/rnn',
    loadComponent: () =>
      import('./features/rnn/rnn-playground/rnn-playground.component').then(
        m => m.RnnPlaygroundComponent
      ),
  },
  {
    path: 'playground/transformer',
    loadComponent: () =>
      import(
        './features/transformer/transformer-playground/transformer-playground.component'
      ).then(m => m.TransformerPlaygroundComponent),
  },
  {
    path: 'playground/gan',
    loadComponent: () =>
      import('./features/gan/gan-playground/gan-playground.component').then(
        m => m.GanPlaygroundComponent
      ),
  },
  {
    path: 'playground/autoencoder',
    loadComponent: () =>
      import(
        './features/autoencoder/autoencoder-playground/autoencoder-playground.component'
      ).then(m => m.AutoencoderPlaygroundComponent),
  },
  { path: '**', redirectTo: '' },
];
