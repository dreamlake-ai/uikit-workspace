import * as React from 'react'
import { renderToString } from 'react-dom/server'
import { expect, it } from 'vitest'
import { WorkflowCanvas } from './WorkflowCanvas'
import type { WorkflowSpec } from './spec'

it('renders wired nodes when an optional presentation object contains no clips', () => {
  const spec: WorkflowSpec = {
    version: 1, name: 'empty-presentation', presentation: {},
    stages: [{id:'batch',title:'Batch'}],
    nodes: ['first','second'].map(id=>({id,stageId:'batch',title:id,kind:'compute',compute:{udf:id}})),
    edges:[{id:'link',from:'first',to:'second'}]
  }
  expect(renderToString(<WorkflowCanvas spec={spec} />)).toContain('empty-presentation workflow canvas')
})
