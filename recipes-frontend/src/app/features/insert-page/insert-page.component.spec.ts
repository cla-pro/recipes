import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';

import { RecipesApiService } from '../../core/services/recipes-api.service';
import { InsertPageComponent } from './insert-page.component';

describe('InsertPageComponent', () => {
  function setup(createRecipeMock?: ReturnType<typeof vi.fn>): {
    fixture: ComponentFixture<InsertPageComponent>;
    component: InsertPageComponent;
    recipesApi: {
      createRecipe: ReturnType<typeof vi.fn>;
    };
  } {
    const recipesApi = {
      createRecipe: createRecipeMock ?? vi.fn().mockReturnValue(of({ id: 1, name: 'Soup', tags: ['quick'] })),
    };

    TestBed.configureTestingModule({
      imports: [InsertPageComponent],
      providers: [{ provide: RecipesApiService, useValue: recipesApi }],
    });

    const fixture = TestBed.createComponent(InsertPageComponent);
    fixture.detectChanges();

    return { fixture, component: fixture.componentInstance, recipesApi };
  }

  function fileSelectionEvent(file: File): Event {
    const input = document.createElement('input');
    Object.defineProperty(input, 'files', {
      value: [file],
      configurable: true,
    });
    return { target: input } as unknown as Event;
  }

  it('sets selected file and auto-fills name from filename when name is empty', () => {
    const { component } = setup();
    const file = new File(['x'], 'my_recipe.pdf', { type: 'application/pdf' });

    component.onFileSelected(fileSelectionEvent(file));

    expect(component.selectedFile).toBe(file);
    expect(component.form.controls.name.value).toBe('my recipe');
  });

  it('does not overwrite existing name when selecting a file', () => {
    const { component } = setup();
    component.form.controls.name.setValue('Custom name');
    const file = new File(['x'], 'other_name.pdf', { type: 'application/pdf' });

    component.onFileSelected(fileSelectionEvent(file));

    expect(component.form.controls.name.value).toBe('Custom name');
  });

  it('shows validation message and skips API call when form is incomplete', () => {
    const { component, recipesApi } = setup();
    component.form.controls.name.setValue('Soup');

    component.save();

    expect(recipesApi.createRecipe).not.toHaveBeenCalled();
    expect(component.message()).toBe('Le nom de la recette et le fichier sont obligatoires');
    expect(component.isError()).toBe(true);
  });

  it('submits valid request, trims/parses fields, and resets form on success', () => {
    const { component, recipesApi } = setup();
    const file = new File(['x'], 'soup.pdf', { type: 'application/pdf' });
    component.selectedFile = file;
    component.form.controls.name.setValue('  Soup  ');
    component.form.controls.tags.setValue('vegan, quick , , ');

    component.save();

    expect(recipesApi.createRecipe).toHaveBeenCalledWith(
      { name: 'Soup', filename: 'soup.pdf', tags: ['vegan', 'quick'] },
      file
    );
    expect(component.form.value).toEqual({ name: '', tags: '' });
    expect(component.selectedFile).toBeNull();
    expect(component.message()).toBe('Recette enregistree');
    expect(component.isError()).toBe(false);
    expect(component.loading()).toBe(false);
  });

  it('shows backend error message when save fails with backend payload', () => {
    const createRecipeMock = vi
      .fn()
      .mockReturnValue(throwError(() => ({ error: { message: 'Validation failed' } })));
    const { component } = setup(createRecipeMock);
    component.form.controls.name.setValue('Soup');
    component.selectedFile = new File(['x'], 'soup.pdf', { type: 'application/pdf' });

    component.save();

    expect(component.message()).toBe("Erreur pendant l'enregistrement: Validation failed");
    expect(component.isError()).toBe(true);
    expect(component.loading()).toBe(false);
  });

  it('shows generic error message when save fails without backend payload', () => {
    const createRecipeMock = vi.fn().mockReturnValue(throwError(() => new Error('network')));
    const { component } = setup(createRecipeMock);
    component.form.controls.name.setValue('Soup');
    component.selectedFile = new File(['x'], 'soup.pdf', { type: 'application/pdf' });

    component.save();

    expect(component.message()).toBe('Une erreur est survenue pendant l enregistrement');
    expect(component.isError()).toBe(true);
    expect(component.loading()).toBe(false);
  });

  it('shows saving state while request is in progress and restores button afterwards', () => {
    const pending = new Subject<unknown>();
    const createRecipeMock = vi.fn().mockReturnValue(pending.asObservable());
    const { fixture, component } = setup(createRecipeMock);
    component.form.controls.name.setValue('Soup');
    component.selectedFile = new File(['x'], 'soup.pdf', { type: 'application/pdf' });

    component.save();
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('button[type="submit"]') as HTMLButtonElement;
    expect(component.loading()).toBe(true);
    expect(button.disabled).toBe(true);
    expect(button.textContent).toContain('Saving...');

    pending.next({});
    pending.complete();
    fixture.detectChanges();

    expect(component.loading()).toBe(false);
    expect(button.disabled).toBe(false);
    expect(button.textContent).toContain('Save recipe');
  });

  it('hides message block when message is empty', () => {
    const { fixture } = setup();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('p')).toBeNull();
  });

  it('renders error style when message is set and isError is true', () => {
    const { fixture, component } = setup();
    component.message.set('Error message');
    component.isError.set(true);
    fixture.detectChanges();

    const message = fixture.nativeElement.querySelector('p') as HTMLParagraphElement;
    expect(message).not.toBeNull();
    expect(message.textContent).toContain('Error message');
    expect(message.classList.contains('error')).toBe(true);
  });
});
