import { Component, input, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'app-social-button',
  imports: [],
  templateUrl: './social-button.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './social-button.component.css',
})
export class SocialButtonComponent {
  public text = input.required();
}
