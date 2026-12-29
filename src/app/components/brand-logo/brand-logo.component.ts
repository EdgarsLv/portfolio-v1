import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-brand-logo',
  imports: [RouterLink],
  templateUrl: './brand-logo.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './brand-logo.component.css',
})
export class BrandLogoComponent {}
