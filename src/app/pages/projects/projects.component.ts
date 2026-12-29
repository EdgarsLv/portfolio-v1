import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ShardTitleComponent } from '../../components/shard-title/shard-title.component';
import { PROJECTS } from '../../data/projects';
import { RevealDirective } from '../../directives/reveal.directive';
import { TiltDirective } from '../../directives/tilt.directive';
import { ThemeService } from '../../services/theme.service';

@Component({
  selector: 'app-projects',
  imports: [RouterLink, ShardTitleComponent, RevealDirective, TiltDirective],
  templateUrl: './projects.component.html',
  styleUrl: './projects.component.css',
})
export class ProjectsComponent {
  private theme = inject(ThemeService);
  protected readonly projects = computed(() =>
    PROJECTS.map((project) => ({
      ...project,
      file: this.theme.theme() === 'dark-theme' ? project.image.dark : project.image.light,
    })),
  );
}
