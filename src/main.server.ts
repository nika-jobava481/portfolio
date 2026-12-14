import { mergeApplicationConfig } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideServerRendering } from '@angular/platform-server';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component';

// Runs at build time only: writes the full page into index.html, so crawlers that don't run JavaScript can read it.
const config = mergeApplicationConfig(appConfig, { providers: [provideServerRendering()] });

export default () => bootstrapApplication(AppComponent, config);
