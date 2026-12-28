import {
  describe,
  expect,
  it,
} from 'vitest';

import { renderComponent } from '../../../test/lib';

import { FormFieldHelperText } from './FormFieldHelperText';

const getRequiredElement = (element: HTMLElement | null): HTMLElement => {
  if (!element) {
    throw new Error('Expected the helper text alert to be rendered.');
  }
  return element;
};

describe('FormFieldHelperText', () => {
  it('shows errors before warning and info messages and honors noIndent', async () => {
    const screen = await renderComponent(
      <FormFieldHelperText
        errorMessage={'A field error'}
        infoMessage={'More information'}
        noIndent
        warningMessage={'A field warning'}
      />,
    );
    const alert = screen.getByRole('alert');
    const alertElement = getRequiredElement(screen.container.querySelector<HTMLElement>('[role="alert"]'));

    await expect.element(alert).toHaveTextContent('A field error');
    await expect.element(alert).toHaveClass('Mui-error');
    expect(window.getComputedStyle(alertElement).marginLeft).toBe('0px');

    await screen.rerender(
      <FormFieldHelperText errorMessage={'A field error'} />,
    );
    const indentedAlert = getRequiredElement(screen.container.querySelector<HTMLElement>('[role="alert"]'));

    expect(window.getComputedStyle(indentedAlert).marginLeft).toBe('-16px');
  });

  it('shows warnings before info and uses the default indentation', async () => {
    const screen = await renderComponent(
      <FormFieldHelperText
        infoMessage={'More information'}
        warningMessage={'A field warning'}
      />,
    );
    const alert = screen.getByRole('alert');
    const alertElement = getRequiredElement(screen.container.querySelector<HTMLElement>('[role="alert"]'));

    await expect.element(alert).toHaveTextContent('A field warning');
    await expect.element(alert).toHaveClass('Mui-warning');
    expect(window.getComputedStyle(alertElement).marginLeft).toBe('-16px');

    await screen.rerender(
      <FormFieldHelperText
        noIndent
        warningMessage={'A field warning'}
      />,
    );
    const unindentedAlert = getRequiredElement(screen.container.querySelector<HTMLElement>('[role="alert"]'));

    expect(window.getComputedStyle(unindentedAlert).marginLeft).toBe('0px');
  });

  it('shows information with noIndent', async () => {
    const screen = await renderComponent(
      <FormFieldHelperText
        infoMessage={'More information'}
        noIndent
      />,
    );
    const alert = screen.getByRole('alert');
    const alertElement = getRequiredElement(screen.container.querySelector<HTMLElement>('[role="alert"]'));

    await expect.element(alert).toHaveTextContent('More information');
    expect(window.getComputedStyle(alertElement).marginLeft).toBe('0px');

    await screen.rerender(
      <FormFieldHelperText infoMessage={'More information'} />,
    );
    const indentedAlert = getRequiredElement(screen.container.querySelector<HTMLElement>('[role="alert"]'));

    expect(window.getComputedStyle(indentedAlert).marginLeft).toBe('-16px');
  });

  it('renders nothing when all messages are empty or omitted', async () => {
    const screen = await renderComponent(
      <FormFieldHelperText
        errorMessage={''}
        infoMessage={''}
        warningMessage={''}
      />,
    );

    expect(screen.container.querySelector('[role="alert"]')).toBeNull();
  });
});
