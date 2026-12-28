import {
  describe,
  expect,
  it,
} from 'vitest';
import type { CommonDbApiPermission } from '@gen-epix/api-commondb';
import { container } from 'tsyringe';
import type {
  CaseDbApiPermission,
  CaseDbGeneticDistanceProtocol,
} from '@gen-epix/api-casedb';
import {
  CaseDbCommandName,
  CaseDbPermissionType,
  CaseDbSeqDistanceType,
} from '@gen-epix/api-casedb';
import { NotificationService } from '@gen-epix/ui-client-common/classes/services/NotificationService';
import {
  mockCrudApi,
  renderRoutedPage,
} from '@gen-epix/ui-client-common/test/lib';

import { GeneticDistanceProtocolsAdminPage } from './GeneticDistanceProtocolsAdminPage';

type ProtocolFixture = { readonly id: string } & CaseDbGeneticDistanceProtocol;

const PROTOCOLS_PATH = '/v1/genetic_distance_protocols';
const URL = '/management/genetic-distance-protocols';
// A ULID rendered as a UUID, as SeqDB can issue them: not a valid RFC version 4 UUID
const SEQDB_PROTOCOL_ID = '018e939f-fcd8-88ba-d459-a67b77026947';
const ID_FIELD = 'SeqDB sequence distance protocol ID';

const PERMISSIONS: CaseDbApiPermission[] = [
  { command_name: CaseDbCommandName.GeneticDistanceProtocolCrudCommand, permission_type: CaseDbPermissionType.CREATE },
  { command_name: CaseDbCommandName.GeneticDistanceProtocolCrudCommand, permission_type: CaseDbPermissionType.UPDATE },
  { command_name: CaseDbCommandName.GeneticDistanceProtocolCrudCommand, permission_type: CaseDbPermissionType.DELETE },
];

const protocolFixture: ProtocolFixture = {
  id: 'protocol-cgmlst',
  min_scale_unit: 1,
  name: 'SALM.CGMLST',
  seqdb_is_integer_distance: true,
  seqdb_max_stored_distance: 20,
  seqdb_seq_distance_protocol_id: SEQDB_PROTOCOL_ID,
  seqdb_seq_distance_type: CaseDbSeqDistanceType.ALLELE_HAMMING,
};

const getNotificationMessages = () => container.resolve(NotificationService).data.map(({ message }) => message);

const renderPage = async (initialItems: CaseDbGeneticDistanceProtocol[] = [protocolFixture], permissions = PERMISSIONS) => {
  const mock = mockCrudApi(PROTOCOLS_PATH, initialItems as ProtocolFixture[]);
  const screen = await renderRoutedPage(
    <GeneticDistanceProtocolsAdminPage />, {
      path: URL,
      permissions: permissions as CommonDbApiPermission[],
      url: URL,
    },
  );
  return { mock, screen };
};

type Screen = Awaited<ReturnType<typeof renderPage>>['screen'];

const openCreateDialog = async (screen: Screen) => {
  await screen.getByRole('button', { name: 'Create item' }).click();
  await expect.element(screen.getByText('Create new genetic distance protocol', { exact: true })).toBeVisible();
};

const fillRequiredFields = async (screen: Screen) => {
  await screen.getByRole('textbox', { exact: true, name: 'Name' }).fill('SALM.SNP');
  await screen.getByRole('textbox', { exact: true, name: ID_FIELD }).fill(SEQDB_PROTOCOL_ID);
  await screen.getByRole('combobox', { name: 'Sequence distance type' }).click();
  await screen.getByRole('option', { exact: true, name: 'SNP_HAMMING' }).click();
  await screen.getByRole('spinbutton', { exact: true, name: 'Minimum scale unit' }).fill('0.5');
};

const openEditDialog = async (screen: Screen) => {
  await screen.getByRole('button', { name: 'Row actions' }).first().click();
  await screen.getByRole('menuitem', { name: 'Edit' }).click();
  await expect.element(screen.getByText('Edit item: SALM.CGMLST', { exact: true })).toBeVisible();
};

describe('GeneticDistanceProtocolsAdminPage', () => {
  it('lists the protocols with their distance type label', async () => {
    const { screen } = await renderPage();

    await expect.element(screen.getByRole('cell', { exact: true, name: 'SALM.CGMLST' })).toBeInTheDocument();
    await expect.element(screen.getByRole('cell', { exact: true, name: 'ALLELE_HAMMING' })).toBeInTheDocument();
    await expect.element(screen.getByRole('cell', { exact: true, name: SEQDB_PROTOCOL_ID })).toBeInTheDocument();
  });

  it('leaves out protocols that have no ID', async () => {
    const { screen } = await renderPage([protocolFixture, { ...protocolFixture, id: null, name: 'WITHOUT.ID' }]);

    await expect.element(screen.getByRole('cell', { exact: true, name: 'SALM.CGMLST' })).toBeInTheDocument();
    await expect.poll(() => screen.getByRole('cell', { exact: true, name: 'WITHOUT.ID' }).query()).toBeNull();
  });

  it('creates a protocol with the required fields, the numeric distance type and the default integer flag', async () => {
    const { mock, screen } = await renderPage();

    await openCreateDialog(screen);
    await fillRequiredFields(screen);
    await screen.getByRole('button', { name: 'Save' }).click();

    await expect.poll(() => mock.calls.filter(({ method }) => method === 'POST')).toHaveLength(1);
    expect(mock.calls.find(({ method }) => method === 'POST')?.body).toEqual(expect.objectContaining({
      min_scale_unit: 0.5,
      name: 'SALM.SNP',
      seqdb_is_integer_distance: false,
      seqdb_seq_distance_protocol_id: SEQDB_PROTOCOL_ID,
      seqdb_seq_distance_type: CaseDbSeqDistanceType.SNP_HAMMING,
    }));
    await expect.poll(getNotificationMessages).toEqual(expect.arrayContaining([expect.stringContaining('has been created.')]));
  });

  it('sends the maximum stored distance when it is filled in', async () => {
    const { mock, screen } = await renderPage();

    await openCreateDialog(screen);
    await fillRequiredFields(screen);
    await screen.getByRole('spinbutton', { exact: true, name: 'Maximum stored distance' }).fill('5');
    await screen.getByRole('button', { name: 'Save' }).click();

    await expect.poll(() => mock.calls.filter(({ method }) => method === 'POST')).toHaveLength(1);
    expect(mock.calls.find(({ method }) => method === 'POST')?.body).toEqual(expect.objectContaining({ seqdb_max_stored_distance: 5 }));
  });

  it('rejects a SeqDB protocol ID that is not a UUID', async () => {
    const { mock, screen } = await renderPage();

    await openCreateDialog(screen);
    await fillRequiredFields(screen);
    await screen.getByRole('textbox', { exact: true, name: ID_FIELD }).fill('not-an-id');
    await screen.getByRole('button', { name: 'Save' }).click();

    await expect.element(screen.getByText('Only a valid UUID is allowed.')).toBeVisible();
    expect(mock.calls.filter(({ method }) => method === 'POST')).toHaveLength(0);
  });

  it('preselects the stored values and saves an edit with a cleared maximum stored distance', async () => {
    const { mock, screen } = await renderPage();

    await openEditDialog(screen);
    await expect.element(screen.getByRole('combobox', { name: 'Sequence distance type' })).toHaveValue('ALLELE_HAMMING');
    await screen.getByRole('spinbutton', { exact: true, name: 'Maximum stored distance' }).fill('');
    await screen.getByRole('button', { name: 'Save' }).click();

    await expect.poll(() => mock.calls.filter(({ method }) => method === 'PUT')).toHaveLength(1);
    const putCall = mock.calls.find(({ method }) => method === 'PUT');
    expect(putCall?.pathname).toBe(`${PROTOCOLS_PATH}/protocol-cgmlst`);
    expect(putCall?.body).toEqual(expect.objectContaining({
      id: 'protocol-cgmlst',
      seqdb_is_integer_distance: true,
      seqdb_seq_distance_type: CaseDbSeqDistanceType.ALLELE_HAMMING,
    }));
    expect((putCall?.body as CaseDbGeneticDistanceProtocol).seqdb_max_stored_distance ?? null).toBeNull();
    await expect.poll(getNotificationMessages).toEqual(expect.arrayContaining([expect.stringContaining('has been saved.')]));
  });

  it('deletes a protocol', async () => {
    const { mock, screen } = await renderPage();

    await screen.getByRole('button', { name: 'Row actions' }).first().click();
    await screen.getByRole('menuitem', { name: 'Delete' }).click();
    await screen.getByRole('button', { name: 'Confirm' }).click();

    await expect.poll(() => mock.calls.filter(({ method }) => method === 'DELETE')).toHaveLength(1);
    expect(mock.calls.find(({ method }) => method === 'DELETE')?.pathname).toBe(`${PROTOCOLS_PATH}/protocol-cgmlst`);
  });

  it('hides the create action without permissions', async () => {
    const { screen } = await renderPage([protocolFixture], []);

    await expect.element(screen.getByRole('cell', { exact: true, name: 'SALM.CGMLST' })).toBeInTheDocument();
    await expect.poll(() => screen.getByRole('button', { name: 'Create item' }).query()).toBeNull();
  });
});
