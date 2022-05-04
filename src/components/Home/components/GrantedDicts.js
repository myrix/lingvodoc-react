import React, { useContext } from "react";
import { connect } from "react-redux";
import { Container, Header, List, Message, Segment, Tab } from "semantic-ui-react";
import { gql, useQuery } from "@apollo/client";
import Immutable, { fromJS, Map } from "immutable";
import PropTypes from "prop-types";
import { pure } from "recompose";
import { bindActionCreators } from "redux";

import { chooseTranslation as T } from "api/i18n";
import Placeholder from "components/Placeholder";
import { setViewMode, setViewSelection } from "ducks/home";
import TranslationContext from "Layout/TranslationContext";
import { assignDictsToTree, buildDictTrees } from "pages/Search/treeBuilder";

import { LanguageTree } from "./AllDicts";
import Tree from "./Tree";

const grantsQuery = gql`
  query Grants {
    grants(has_participant: true) {
      id
      translations
      issuer_translations
      grant_number
    }
  }
`;

const organizationsQuery = gql`
  query Organizations {
    organizations(has_participant: true) {
      id
      translations
    }
  }
`;

const grantId = id => `grant_${id}`;

function restDictionaries(dicts, grants) {
  const grantedDicts = grants
    .flatMap(grant => grant.getIn(["additional_metadata", "participant"]) || new Immutable.List())
    .toSet();
  return dicts.reduce((acc, dict, id) => (grantedDicts.has(id) ? acc : acc.push(dict)), new Immutable.List());
}

function GrantedDicts(props) {
  const { mode, isAuthenticated, viewMode, selectedViewValue, actions } = props;

  const getTranslation = useContext(TranslationContext);
  const { loading, error, data } = useQuery(mode == "grant" ? grantsQuery : organizationsQuery);

  if (error) {
    return (
      <Container className="published" textAlign="center" style={{ marginTop: "1em" }}>
        <Message compact negative>
          {getTranslation("Grant data loading error, please contact adiministrators.")}
        </Message>
      </Container>
    );
  }

  if (loading) {
    return <Placeholder />;
  }

  const group_entity_list = mode == "grant" ? data.grants : data.organizations;
  const group_entity_dict = {};

  for (const group_entity of group_entity_list) {
    group_entity_dict[`${group_entity.id}`] = group_entity;
  }

  return (
    <Tab
      activeIndex={viewMode == "full" ? 1 : 0}
      onTabChange={(e, data) => actions.setViewMode(data.activeIndex ? "full" : null)}
      panes={[
        {
          menuItem: getTranslation("Contents"),
          render: () => (
            <div>
              <Container className="container-gray">
                {mode == "grant" && (
                  <Header>{`${getTranslation("The work is supported by the following grants")}:`}</Header>
                )}
                <List ordered className="lingvo-list">
                  {group_entity_list.map(group_entity => (
                    <List.Item
                      key={group_entity.id}
                      as="a"
                      onClick={() =>
                        actions.setViewSelection(
                          mode == "grant"
                            ? { byGrants: true, grantId: group_entity.id }
                            : { byOrganizations: true, organizationId: group_entity.id }
                        )
                      }
                    >
                      {T(group_entity.translations) +
                        (mode == "grant"
                          ? ` (${T(group_entity.issuer_translations)} ${group_entity.grant_number})`
                          : "")}
                    </List.Item>
                  ))}
                </List>
              </Container>
              {selectedViewValue && (
                <LanguageTree sourceSelection={selectedViewValue} canSelectDictionaries={isAuthenticated} />
              )}
            </div>
          )
        },
        {
          menuItem: getTranslation("Dictionaries"),
          render: () => (
            <div>
              <Container className="container-gray">
                {mode == "grant" && (
                  <Header>{`${getTranslation("The work is supported by the following grants")}:`}</Header>
                )}
                <List ordered className="lingvo-list">
                  {group_entity_list.map(group_entity => (
                    <List.Item key={group_entity.id} as="a" onClick={e => navigateToGrant(e, group_entity)}>
                      {T(group_entity.translations) +
                        (mode == "grant"
                          ? ` (${T(group_entity.issuer_translations)} ${group_entity.grant_number})`
                          : "")}
                    </List.Item>
                  ))}
                </List>
              </Container>
              <LanguageTree
                sourceSelection={{ [mode == "grant" ? "byGrants" : "byOrganizations"]: true }}
                nodeDict={group_entity_dict}
                multiple={true}
                canSelectDictionaries={isAuthenticated}
              />
            </div>
          )
        }
      ]}
    />
  );

  const dicts = fromJS(dictionaries).reduce((acc, dict) => acc.set(dict.get("id"), dict), new Map());

  // build grant trees
  const trees = grants
    .map(grant => {
      // list of dictionary ids involved in this grant
      const dictIds = grant.getIn(["additional_metadata", "participant"]) || new Immutable.List();
      const pickedDicts = dictIds.map(id => dicts.get(id)).filter(d => !!d);

      const result = {
        id: grant.get("id"),
        title: T(grant.get("translations").toJS()),
        tree: assignDictsToTree(
          buildDictTrees(
            fromJS({
              lexical_entries: [],
              perspectives,
              dictionaries: pickedDicts
            })
          ),
          languagesTree
        )
      };

      if (mode == "grant") {
        result.issuer = grant.get("issuer");
        result.number = grant.get("grant_number");
      }

      return result;
    })
    .filter(t => t.tree.size > 0);

  // build tree of dictionaries not included in grants
  const restTree = assignDictsToTree(
    buildDictTrees(
      fromJS({
        lexical_entries: [],
        perspectives,
        dictionaries: restDictionaries(dicts, grants)
      })
    ),
    languagesTree
  );

  const navigateToGrant = (e, grant) => {
    e.preventDefault();
    document.getElementById(grantId(grant.id)).scrollIntoView();
  };

  return null;

  return (
    <div>
      <Container className="container-gray">
        {trees.map(grant => (
          <div id={grantId(grant.id)} key={grant.id} className="grant">
            <Header>{grant.title + (mode == "grant" ? `(${grant.issuer} ${grant.number})` : "")}</Header>
            <Tree tree={grant.tree} canSelectDictionaries={isAuthenticated} />
          </div>
        ))}
      </Container>

      <Container className="container-gray">
        <div className="grant">
          <div className="grant-title">{getTranslation("Individual work")}</div>
          <Tree tree={restTree} canSelectDictionaries={isAuthenticated} />
        </div>
      </Container>
    </div>
  );
}

GrantedDicts.propTypes = {
  /*languagesTree: PropTypes.instanceOf(Immutable.List).isRequired,
  dictionaries: PropTypes.instanceOf(Immutable.Map).isRequired,
  perspectives: PropTypes.instanceOf(Immutable.List).isRequired,
  grants: PropTypes.instanceOf(Immutable.List).isRequired,*/
  isAuthenticated: PropTypes.bool
};

GrantedDicts.defaultProps = {
  isAuthenticated: false
};

export default connect(
  ({ home: { viewMode, selectedViewValue } }) => ({ viewMode, selectedViewValue }),
  dispatch => ({
    actions: bindActionCreators(
      {
        setViewMode,
        setViewSelection
      },
      dispatch
    )
  })
)(GrantedDicts);
