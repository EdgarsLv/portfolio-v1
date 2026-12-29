import { TestBed } from '@angular/core/testing';
import { ShardTitleComponent } from './shard-title.component';

describe('ShardTitleComponent', () => {
  it('should keep a readable heading behind the 3D letters', async () => {
    const fixture = TestBed.createComponent(ShardTitleComponent);
    fixture.componentRef.setInput('word', 'EDGARS');
    fixture.componentRef.setInput('label', 'Edgars Pucens');
    fixture.autoDetectChanges();
    await fixture.whenStable();
    const heading = fixture.nativeElement.querySelector('h1') as HTMLElement;
    expect(heading.textContent?.trim()).toBe('EDGARS');
    expect(heading.getAttribute('aria-label')).toBe('Edgars Pucens');
  });
});
