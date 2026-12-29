import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CursorTrailComponent } from '../../components/cursor-trail/cursor-trail.component';
import { FooterComponent } from './components/footer/footer.component';
import { HeaderComponent } from './components/header/header.component';

@Component({
  selector: 'app-public-layout',
  imports: [RouterOutlet, FooterComponent, HeaderComponent, CursorTrailComponent],
  templateUrl: './public-layout.component.html',
  styleUrl: './public-layout.component.css',
})
export class PublicLayoutComponent {}
