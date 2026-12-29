import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DesktopImageComponent } from './desktop-image.component';

describe('DesktopImageComponent', () => {
  let component: DesktopImageComponent;
  let fixture: ComponentFixture<DesktopImageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DesktopImageComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(DesktopImageComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('srcImg', 'npm.png');
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should build the image path from the file name', () => {
    const img = fixture.nativeElement.querySelector('img') as HTMLImageElement;
    expect(img.getAttribute('src')).toBe('/assets/images/npm.png');
  });
});
