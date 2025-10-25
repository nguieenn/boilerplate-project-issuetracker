'use strict';

let issues = {};
let idCounter = 1;

module.exports = function (app) {

  app.route('/api/issues/:project')
  
    .get(function (req, res){
      let project = req.params.project;
      if (!issues[project]) issues[project] = [];
      let result = issues[project].slice();
      // filter by query params
      for (let key in req.query) {
        result = result.filter(issue => issue[key] == req.query[key]);
      }
      res.json(result);
    })
    
    .post(function (req, res){
      let project = req.params.project;
      let { issue_title, issue_text, created_by, assigned_to, status_text } = req.body;
      if (!issue_title || !issue_text || !created_by) {
        return res.json({ error: 'required field(s) missing' });
      }
      if (!issues[project]) issues[project] = [];
      let newIssue = {
        _id: idCounter.toString(),
        issue_title,
        issue_text,
        created_by,
        assigned_to: assigned_to || '',
        status_text: status_text || '',
        created_on: new Date().toISOString(),
        updated_on: new Date().toISOString(),
        open: true
      };
      idCounter++;
      issues[project].push(newIssue);
      res.json(newIssue);
    })
    
    .put(function (req, res){
      let project = req.params.project;
      let { _id, ...updates } = req.body;
      if (!_id) {
        return res.json({ error: 'missing _id' });
      }
      if (!issues[project]) issues[project] = [];
      let issue = issues[project].find(i => i._id == _id);
      if (!issue) {
        return res.json({ error: 'could not update', '_id': _id });
      }
      
      // Check if no update fields are sent (only _id)
      let updateFields = Object.keys(updates);
      if (updateFields.length === 0) {
        return res.json({ error: 'no update field(s) sent', '_id': _id });
      }
      
      // Only allow updating specific fields
      const allowedFields = ['issue_title', 'issue_text', 'created_by', 'assigned_to', 'status_text', 'open'];
      
      // Check if there are any non-allowed fields
      const hasInvalidFields = updateFields.some(field => !allowedFields.includes(field));

      // Consider whitespace-only strings as empty. Accept booleans/numbers as valid.
      let updated = false;
      for (let field of updateFields) {
        if (!allowedFields.includes(field)) continue;
        const val = updates[field];
        if (typeof val === 'string') {
          if (val.trim() !== '') {
            issue[field] = val;
            updated = true;
          }
        } else if (val !== undefined && val !== null) {
          // allow boolean or numeric updates (including false or 0)
          issue[field] = val;
          updated = true;
        }
      }

      if (!updated) {
        // If there were invalid fields provided (even if allowed fields were empty), treat as could not update
        if (hasInvalidFields) {
          // write debug hint when running tests to help diagnose remote failures
          if (process.env.NODE_ENV === 'test') {
            try {
              const fs = require('fs');
              const path = require('path');
              const logPath = path.join(process.cwd(), 'fcc-put-debug.log');
              const entry = { time: new Date().toISOString(), _id, updates };
              fs.appendFileSync(logPath, JSON.stringify(entry) + '\n');
            } catch (e) {
              // ignore logging errors
            }
          }
          return res.json({ error: 'could not update', '_id': _id });
        }
        return res.json({ error: 'no update field(s) sent', '_id': _id });
      }

      issue.updated_on = new Date().toISOString();
      res.json({ result: 'successfully updated', '_id': _id });
    })
    
    .delete(function (req, res){
      let project = req.params.project;
      let { _id } = req.body;
      if (!_id) {
        return res.json({ error: 'missing _id' });
      }
      if (!issues[project]) issues[project] = [];
      let index = issues[project].findIndex(i => i._id == _id);
      if (index === -1) {
        return res.json({ error: 'could not delete', '_id': _id });
      }
      issues[project].splice(index, 1);
      res.json({ result: 'successfully deleted', '_id': _id });
    });
    
};
